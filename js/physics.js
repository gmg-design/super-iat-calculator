/**
 * Thermodynamic engine and NTC combination solver for motorcycle IAT sensors.
 * All functions are pure, deterministic, and have zero DOM dependencies.
 */

import {
  ENRICHMENT_LEVELS,
  INPUT_LIMITS,
  KELVIN_OFFSET,
  OEM_PRESETS,
  SAFETY_LIMITS,
  STOICH_AFR,
  T_REF_C,
  T_REF_K,
  TEST_TEMPERATURES_C,
  WIZARD_MARKET_BETAS,
  WIZARD_RULES,
} from './constants.js';

/**
 * Ensures a numeric value is finite and strictly positive.
 * @param {number} value
 * @param {string} name
 */
function assertFinitePositive(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite positive number.`);
  }
}

/**
 * Ensures a numeric value falls within a closed interval [min, max].
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @param {string} label
 */
function assertInRange(value, min, max, label) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${label} must be between ${min} and ${max}.`);
  }
}

/**
 * Formats a nominal NTC resistance value without trailing zeros (e.g. 18.0 -> "18", 4.7 -> "4.7").
 * @param {number} value
 * @returns {string}
 */
export function formatNominal(value) {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

/**
 * Deterministic candidate comparator minimizing absolute error, then spread, then r1/r2.
 * @param {{ err: number, r1: number, r2: number|null }} a
 * @param {{ err: number, r1: number, r2: number|null }} b
 * @returns {number}
 */
function compareCandidates(a, b) {
  const errDiff = a.err - b.err;
  if (Math.abs(errDiff) > 1e-12) {
    return errDiff;
  }
  const spreadA = a.r2 === null ? 0 : Math.abs(a.r2 - a.r1);
  const spreadB = b.r2 === null ? 0 : Math.abs(b.r2 - b.r1);
  if (Math.abs(spreadA - spreadB) > 1e-12) {
    return spreadA - spreadB;
  }
  if (a.r1 !== b.r1) {
    return a.r1 - b.r1;
  }
  return (a.r2 ?? 0) - (b.r2 ?? 0);
}

/**
 * Converts Celsius to Kelvin.
 * @param {number} tempC
 * @returns {number}
 */
export function celsiusToKelvin(tempC) {
  if (typeof tempC !== 'number' || !Number.isFinite(tempC) || tempC <= -KELVIN_OFFSET) {
    throw new RangeError(`Invalid °C temperature: must be > -${KELVIN_OFFSET} °C.`);
  }
  return tempC + KELVIN_OFFSET;
}

/**
 * Converts Kelvin to Celsius.
 * @param {number} tempK
 * @returns {number}
 */
export function kelvinToCelsius(tempK) {
  assertFinitePositive(tempK, 'Kelvin temperature');
  return tempK - KELVIN_OFFSET;
}

/**
 * Computes NTC thermistor resistance at a given temperature using the 2-parameter Beta equation.
 * @param {number} r25 Nominal resistance at 25 °C (kΩ).
 * @param {number} beta Beta constant B25/85 (K).
 * @param {number} tempC Temperature (°C).
 * @returns {number} Resistance at temperature (kΩ).
 */
export function ntcResistance(r25, beta, tempC) {
  assertFinitePositive(r25, 'Resistance R25');
  assertFinitePositive(beta, 'Beta constant');
  const tk = celsiusToKelvin(tempC);
  return r25 * Math.exp(beta * (1 / tk - 1 / T_REF_K));
}

/**
 * Computes the equivalent temperature read by the ECU given a resistance and the OEM curve.
 * @param {number} resistance Resistance seen by the ECU (kΩ).
 * @param {number} rOem OEM resistance at 25 °C (kΩ).
 * @param {number} bOem OEM Beta constant (K).
 * @returns {number} Equivalent temperature (°C).
 */
export function temperatureFromResistance(resistance, rOem, bOem) {
  assertFinitePositive(resistance, 'Resistance');
  assertFinitePositive(rOem, 'OEM R25');
  assertFinitePositive(bOem, 'OEM Beta');
  const invT = (1 / T_REF_K) + Math.log(resistance / rOem) / bOem;
  if (!Number.isFinite(invT) || invT <= 0) {
    throw new RangeError('Resistance outside the physically valid NTC curve domain.');
  }
  return kelvinToCelsius(1 / invT);
}

/**
 * Derives nominal R25 at 25 °C from a multimeter measurement at ambient temperature.
 * @param {number} rMeasured Measured resistance across sensor (kΩ).
 * @param {number} tempC Ambient temperature during measurement (°C).
 * @param {number} bOem Estimated OEM Beta constant (K).
 * @returns {number} Equivalent R25 at 25 °C (kΩ).
 */
export function deriveR25FromMeasurement(rMeasured, tempC, bOem) {
  assertInRange(rMeasured, INPUT_LIMITS.measRMin, INPUT_LIMITS.measRMax, 'Measured resistance (kΩ)');
  assertInRange(tempC, INPUT_LIMITS.measTMin, INPUT_LIMITS.measTMax, 'Measurement temperature (°C)');
  assertInRange(bOem, INPUT_LIMITS.bOemMin, INPUT_LIMITS.bOemMax, 'OEM Beta constant (K)');
  const tk = celsiusToKelvin(tempC);
  return rMeasured / Math.exp(bOem * (1 / tk - 1 / T_REF_K));
}

/**
 * Derives both Beta constant (B25/85) and nominal R25 from two multimeter readings.
 * @param {number} r1 First resistance reading (kΩ).
 * @param {number} t1C Temperature at first reading (°C).
 * @param {number} r2 Second resistance reading (kΩ).
 * @param {number} t2C Temperature at second reading (°C).
 * @returns {{ r25: number, beta: number }}
 */
export function deriveOemFromTwoPoints(r1, t1C, r2, t2C) {
  assertInRange(r1, INPUT_LIMITS.measRMin, INPUT_LIMITS.measRMax, 'Resistance R1 (kΩ)');
  assertInRange(r2, INPUT_LIMITS.measRMin, INPUT_LIMITS.measRMax, 'Resistance R2 (kΩ)');
  assertInRange(t1C, INPUT_LIMITS.measTMin, INPUT_LIMITS.measTMax, 'Temperature T1 (°C)');
  assertInRange(t2C, INPUT_LIMITS.measTMin, INPUT_LIMITS.measTMax, 'Temperature T2 (°C)');

  if (Math.abs(t1C - t2C) < 1.0) {
    throw new RangeError('Temperatures T1 and T2 must differ by at least 1 °C.');
  }

  const t1K = celsiusToKelvin(t1C);
  const t2K = celsiusToKelvin(t2C);
  const betaRaw = Math.log(r1 / r2) / (1 / t1K - 1 / t2K);

  if (!Number.isFinite(betaRaw) || betaRaw < INPUT_LIMITS.bOemMin || betaRaw > INPUT_LIMITS.bOemMax) {
    throw new RangeError(
      `Calculated Beta (${Number.isFinite(betaRaw) ? Math.round(betaRaw) : 'NaN'} K) is outside ${INPUT_LIMITS.bOemMin}–${INPUT_LIMITS.bOemMax} K.`
    );
  }

  const beta = Math.round(betaRaw);
  const r25 = r1 / Math.exp(betaRaw * (1 / t1K - 1 / T_REF_K));
  return { r25, beta };
}

/**
 * Computes fuel enrichment percentage induced by a thermal shift (ideal gas density scaling).
 * @param {number} realTempC Real ambient air temperature (°C).
 * @param {number} ecuTempC Air temperature perceived by the ECU (°C).
 * @returns {number} Percentage increase in estimated air mass / fuel (%).
 */
export function fuelEnrichmentPct(realTempC, ecuTempC) {
  const realK = celsiusToKelvin(realTempC);
  const ecuK = celsiusToKelvin(ecuTempC);
  return ((realK / ecuK) - 1) * 100;
}

/**
 * Validates primary calculator inputs against safe bounds.
 * Returns structured error metadata for bilingual UI rendering.
 * @param {{ rOem: number, bOem: number, gainPct: number, bTest?: number|null }} params
 * @returns {{
 *   valid: boolean,
 *   errors: Array<{ field: string, code: string, min: number, max: number, message: string }>
 * }}
 */
export function validateCalculatorInputs({ rOem, bOem, gainPct, bTest = null }) {
  const errors = [];

  if (typeof rOem !== 'number' || !Number.isFinite(rOem) || rOem < INPUT_LIMITS.rOemMin || rOem > INPUT_LIMITS.rOemMax) {
    errors.push({
      field: 'rOem',
      code: Number.isFinite(rOem) ? 'out_of_range' : 'invalid_number',
      min: INPUT_LIMITS.rOemMin,
      max: INPUT_LIMITS.rOemMax,
      message: `OEM R25 must be between ${INPUT_LIMITS.rOemMin} and ${INPUT_LIMITS.rOemMax} kΩ.`,
    });
  }
  if (typeof bOem !== 'number' || !Number.isFinite(bOem) || bOem < INPUT_LIMITS.bOemMin || bOem > INPUT_LIMITS.bOemMax) {
    errors.push({
      field: 'bOem',
      code: Number.isFinite(bOem) ? 'out_of_range' : 'invalid_number',
      min: INPUT_LIMITS.bOemMin,
      max: INPUT_LIMITS.bOemMax,
      message: `OEM Beta must be between ${INPUT_LIMITS.bOemMin} and ${INPUT_LIMITS.bOemMax} K.`,
    });
  }
  if (typeof gainPct !== 'number' || !Number.isFinite(gainPct) || gainPct < INPUT_LIMITS.gainMin || gainPct > INPUT_LIMITS.gainMax) {
    errors.push({
      field: 'gainPct',
      code: Number.isFinite(gainPct) ? 'out_of_range' : 'invalid_number',
      min: INPUT_LIMITS.gainMin,
      max: INPUT_LIMITS.gainMax,
      message: `Fuel enrichment must be between ${INPUT_LIMITS.gainMin}% and ${INPUT_LIMITS.gainMax}%.`,
    });
  }
  if (bTest !== null && bTest !== undefined) {
    if (typeof bTest !== 'number' || !Number.isFinite(bTest) || bTest < INPUT_LIMITS.bTestMin || bTest > INPUT_LIMITS.bTestMax) {
      errors.push({
        field: 'bTest',
        code: Number.isFinite(bTest) ? 'out_of_range' : 'invalid_number',
        min: INPUT_LIMITS.bTestMin,
        max: INPUT_LIMITS.bTestMax,
        message: `Test NTC Beta must be between ${INPUT_LIMITS.bTestMin} and ${INPUT_LIMITS.bTestMax} K.`,
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Computes all target parameters at 25 °C from OEM sensor specs and desired enrichment.
 * @param {{ rOem: number, bOem: number, gainPct: number }} params
 * @returns {{
 *   rOem: number,
 *   bOem: number,
 *   gainPct: number,
 *   kFuel: number,
 *   tSimC: number,
 *   deltaTC: number,
 *   rTarget: number,
 *   bIdeal: number,
 *   afr: number,
 *   rSeries: number
 * }}
 */
export function calculateTargetParams({ rOem, bOem, gainPct }) {
  assertFinitePositive(rOem, 'OEM R25');
  assertFinitePositive(bOem, 'OEM Beta');
  assertFinitePositive(gainPct, 'Fuel enrichment (%)');

  const kFuel = 1.0 + gainPct / 100.0;
  const tSimK = T_REF_K / kFuel;
  const tSimC = kelvinToCelsius(tSimK);
  const deltaTC = tSimK - T_REF_K;
  const rTarget = rOem * Math.exp(bOem * (1 / tSimK - 1 / T_REF_K));
  const bIdeal = Math.round(bOem * kFuel);
  const afr = STOICH_AFR / kFuel;
  const rSeries = Math.max(0, rTarget - rOem);

  return {
    rOem,
    bOem,
    gainPct,
    kFuel,
    tSimC,
    deltaTC,
    rTarget,
    bIdeal,
    afr,
    rSeries,
  };
}

/**
 * Classifies target error percentage into severity tiers for precision badges.
 * @param {number} errPct
 * @returns {'ok'|'warn'|'high'}
 */
export function classifyErrorSeverity(errPct) {
  if (typeof errPct !== 'number' || !Number.isFinite(errPct)) {
    return 'high';
  }
  const absErr = Math.abs(errPct);
  if (absErr <= 2.0) {
    return 'ok';
  }
  if (absErr <= 5.0) {
    return 'warn';
  }
  return 'high';
}

/**
 * Solves the 4 best commercial NTC combinations for direct internal replacement.
 * @param {{
 *   rOem: number,
 *   bOem: number,
 *   rTarget: number,
 *   seriesValues: readonly number[]
 * }} params
 * @returns {Array<{
 *   id: string,
 *   title: string,
 *   shortTitle: string,
 *   mode: 'replace_parallel'|'replace_series'|'replace_single',
 *   r1: number,
 *   r2: number|null,
 *   addonR25: number,
 *   eqR25: number,
 *   errPct: number,
 *   severity: 'ok'|'warn'|'high',
 *   actualGainPct: number,
 *   componentLabel: string
 * }>}
 */
export function findBestCombinations({ rOem, bOem, rTarget, seriesValues }) {
  assertFinitePositive(rOem, 'OEM R25');
  assertFinitePositive(bOem, 'OEM Beta');
  assertFinitePositive(rTarget, 'Target resistance');
  if (!Array.isArray(seriesValues) || seriesValues.length === 0) {
    throw new RangeError('seriesValues must contain at least one nominal resistance.');
  }

  const normalizedValues = Array.from(
    new Set(
      seriesValues.map((val) => {
        assertFinitePositive(val, 'NTC series value');
        return val;
      })
    )
  ).sort((a, b) => a - b);

  const singles = [];
  const parallels = [];
  const seriesPairs = [];

  for (let i = 0; i < normalizedValues.length; i += 1) {
    const r1 = normalizedValues[i];

    singles.push({
      r1,
      r2: null,
      addonR25: r1,
      eqR25: r1,
      err: Math.abs(r1 - rTarget),
    });

    for (let j = i; j < normalizedValues.length; j += 1) {
      const r2 = normalizedValues[j];
      const parEq = (r1 * r2) / (r1 + r2);
      const serEq = r1 + r2;

      parallels.push({
        r1,
        r2,
        addonR25: parEq,
        eqR25: parEq,
        err: Math.abs(parEq - rTarget),
      });

      seriesPairs.push({
        r1,
        r2,
        addonR25: serEq,
        eqR25: serEq,
        err: Math.abs(serEq - rTarget),
      });
    }
  }

  singles.sort(compareCandidates);
  parallels.sort(compareCandidates);
  seriesPairs.sort(compareCandidates);

  const bestPar = parallels[0];
  const secondPar = parallels[1] ?? parallels[0];
  const bestSer = seriesPairs[0];
  const bestSingle = singles[0];

  function buildConfig({ id, title, shortTitle, mode, candidate, componentLabel }) {
    const errPct = ((candidate.eqR25 - rTarget) / rTarget) * 100;
    const tEcu25 = temperatureFromResistance(candidate.eqR25, rOem, bOem);
    const actualGainPct = fuelEnrichmentPct(T_REF_C, tEcu25);

    return {
      id,
      title,
      shortTitle,
      mode,
      r1: candidate.r1,
      r2: candidate.r2,
      addonR25: candidate.addonR25,
      eqR25: candidate.eqR25,
      errPct,
      severity: classifyErrorSeverity(errPct),
      actualGainPct,
      componentLabel,
    };
  }

  return [
    buildConfig({
      id: 'replace_par_1',
      title: '1. Internal Replacement (2 NTCs in Parallel — Top Precision)',
      shortTitle: 'Parallel Top',
      mode: 'replace_parallel',
      candidate: bestPar,
      componentLabel: `${formatNominal(bestPar.r1)} kΩ // ${formatNominal(bestPar.r2)} kΩ`,
    }),
    buildConfig({
      id: 'replace_par_2',
      title: '2. Internal Replacement (Alternative 2 NTCs in Parallel)',
      shortTitle: 'Parallel Alt.',
      mode: 'replace_parallel',
      candidate: secondPar,
      componentLabel: `${formatNominal(secondPar.r1)} kΩ // ${formatNominal(secondPar.r2)} kΩ`,
    }),
    buildConfig({
      id: 'replace_ser_1',
      title: '3. Internal Replacement (2 NTCs in Series)',
      shortTitle: 'Internal Series',
      mode: 'replace_series',
      candidate: bestSer,
      componentLabel: `${formatNominal(bestSer.r1)} kΩ + ${formatNominal(bestSer.r2)} kΩ`,
    }),
    buildConfig({
      id: 'replace_single',
      title: '4. Internal Replacement (Single NTC)',
      shortTitle: 'Single NTC',
      mode: 'replace_single',
      candidate: bestSingle,
      componentLabel: `1x ${formatNominal(bestSingle.r1)} kΩ`,
    }),
  ];
}

/**
 * Simulates electrical and thermal behavior of an NTC configuration at a given temperature.
 * External series modes use bOem for the OEM sensor and bTest for added NTC thermistor(s).
 * @param {{
 *   config: { mode: string, r1: number, r2: number|null },
 *   rOem: number,
 *   bOem: number,
 *   bTest: number,
 *   tempC: number
 * }} params
 * @returns {{
 *   tempC: number,
 *   rOem: number,
 *   r1: number,
 *   r2: number|null,
 *   rAddon: number,
 *   rTotal: number,
 *   tEcuC: number,
 *   deltaTC: number,
 *   enrichmentPct: number
 * }}
 */
export function evaluateConfigAtTemp({ config, rOem, bOem, bTest, tempC }) {
  if (!config || typeof config !== 'object') {
    throw new TypeError('Missing or invalid NTC configuration.');
  }
  assertFinitePositive(rOem, 'OEM R25');
  assertFinitePositive(bOem, 'OEM Beta');
  assertFinitePositive(bTest, 'Test Beta');

  const rOemAtT = ntcResistance(rOem, bOem, tempC);
  const r1AtT = ntcResistance(config.r1, bTest, tempC);
  const r2AtT = config.r2 !== null && config.r2 !== undefined
    ? ntcResistance(config.r2, bTest, tempC)
    : null;

  let rAddon;
  let rTotal;

  switch (config.mode) {
    case 'replace_parallel':
      if (r2AtT === null) {
        throw new RangeError('Parallel configuration requires two NTC thermistors.');
      }
      rAddon = (r1AtT * r2AtT) / (r1AtT + r2AtT);
      rTotal = rAddon;
      break;
    case 'replace_series':
      if (r2AtT === null) {
        throw new RangeError('Internal series configuration requires two NTC thermistors.');
      }
      rAddon = r1AtT + r2AtT;
      rTotal = rAddon;
      break;
    case 'replace_single':
      rAddon = r1AtT;
      rTotal = r1AtT;
      break;
    case 'external_series_parallel':
      if (r2AtT === null) {
        throw new RangeError('External parallel series module requires two NTC thermistors.');
      }
      rAddon = (r1AtT * r2AtT) / (r1AtT + r2AtT);
      rTotal = rOemAtT + rAddon;
      break;
    case 'external_series_single':
      rAddon = r1AtT;
      rTotal = rOemAtT + rAddon;
      break;
    default:
      throw new Error(`Unsupported configuration mode: ${String(config.mode)}`);
  }

  const tEcuC = temperatureFromResistance(rTotal, rOem, bOem);
  const deltaTC = tEcuC - tempC;
  const enrichmentPct = fuelEnrichmentPct(tempC, tEcuC);

  return {
    tempC,
    rOem: rOemAtT,
    r1: r1AtT,
    r2: r2AtT,
    rAddon,
    rTotal,
    tEcuC,
    deltaTC,
    enrichmentPct,
  };
}

/**
 * Builds a custom bench-simulator configuration from user-owned NTC resistor values.
 * @param {{
 *   mode: 'replace_parallel'|'replace_series'|'replace_single'|'external_series_parallel'|'external_series_single',
 *   r1: number,
 *   r2?: number|null,
 *   rOem: number,
 *   bOem: number,
 *   rTarget: number
 * }} params
 */
export function buildCustomConfig({ mode, r1, r2 = null, rOem, bOem, rTarget }) {
  assertFinitePositive(rOem, 'OEM R25');
  assertFinitePositive(bOem, 'OEM Beta');
  assertFinitePositive(rTarget, 'Target resistance');
  assertFinitePositive(r1, 'Custom NTC R1');

  const needsPair =
    mode === 'replace_parallel' ||
    mode === 'replace_series' ||
    mode === 'external_series_parallel';

  let normR1 = r1;
  let normR2 = null;

  if (needsPair) {
    assertFinitePositive(r2, 'Custom NTC R2');
    if (r1 <= r2) {
      normR1 = r1;
      normR2 = r2;
    } else {
      normR1 = r2;
      normR2 = r1;
    }
  }

  let addonR25;
  let eqR25;
  let componentLabel;

  switch (mode) {
    case 'replace_parallel':
      addonR25 = (normR1 * normR2) / (normR1 + normR2);
      eqR25 = addonR25;
      componentLabel = `${formatNominal(normR1)} kΩ // ${formatNominal(normR2)} kΩ`;
      break;
    case 'replace_series':
      addonR25 = normR1 + normR2;
      eqR25 = addonR25;
      componentLabel = `${formatNominal(normR1)} kΩ + ${formatNominal(normR2)} kΩ`;
      break;
    case 'replace_single':
      addonR25 = normR1;
      eqR25 = normR1;
      componentLabel = `1x ${formatNominal(normR1)} kΩ`;
      break;
    case 'external_series_parallel':
      addonR25 = (normR1 * normR2) / (normR1 + normR2);
      eqR25 = rOem + addonR25;
      componentLabel = `OEM IAT + (${formatNominal(normR1)} kΩ // ${formatNominal(normR2)} kΩ = ${addonR25.toFixed(2)} kΩ)`;
      break;
    case 'external_series_single':
      addonR25 = normR1;
      eqR25 = rOem + normR1;
      componentLabel = `OEM IAT + 1x ${formatNominal(normR1)} kΩ`;
      break;
    default:
      throw new Error(`Unsupported custom configuration mode: ${String(mode)}`);
  }

  const errPct = ((eqR25 - rTarget) / rTarget) * 100;
  const tEcu25 = temperatureFromResistance(eqR25, rOem, bOem);
  const actualGainPct = fuelEnrichmentPct(T_REF_C, tEcu25);

  return {
    id: 'custom_sim',
    title: 'Custom NTC Bench Simulation (Owned Parts)',
    shortTitle: 'Custom NTC',
    mode,
    r1: normR1,
    r2: normR2,
    addonR25,
    eqR25,
    errPct,
    severity: classifyErrorSeverity(errPct),
    actualGainPct,
    componentLabel,
  };
}

/**
 * Evaluates resistance and enrichment tolerance bounds around a simulated row.
 * @param {{ tempC: number, rTotal: number }} row
 * @param {number} tolPct
 * @param {number} rOem
 * @param {number} bOem
 * @returns {{ rMin: number, rMax: number, gainMinPct: number, gainMaxPct: number }|null}
 */
export function computeToleranceBand(row, tolPct, rOem, bOem) {
  if (!Number.isFinite(tolPct) || tolPct <= 0) {
    return null;
  }
  const rMin = row.rTotal * (1 - tolPct / 100);
  const rMax = row.rTotal * (1 + tolPct / 100);
  try {
    const tEcuWarm = temperatureFromResistance(rMin, rOem, bOem);
    const tEcuCold = temperatureFromResistance(rMax, rOem, bOem);
    return {
      rMin,
      rMax,
      gainMinPct: fuelEnrichmentPct(row.tempC, tEcuWarm),
      gainMaxPct: fuelEnrichmentPct(row.tempC, tEcuCold),
    };
  } catch {
    return null;
  }
}

/**
 * Generates the multimeter bench verification table across a list of temperatures.
 * Optionally attaches tolerance band bounds (rMin, rMax, gainMinPct, gainMaxPct).
 * @param {{
 *   config: { mode: string, r1: number, r2: number|null },
 *   rOem: number,
 *   bOem: number,
 *   bTest: number,
 *   temps?: readonly number[],
 *   tolPct?: number
 * }} params
 */
export function generateTestTable({
  config,
  rOem,
  bOem,
  bTest,
  temps = TEST_TEMPERATURES_C,
  tolPct = 0,
}) {
  if (!Array.isArray(temps) || temps.length === 0) {
    throw new RangeError('Test temperature list cannot be empty.');
  }
  return temps.map((tempC) => {
    const row = evaluateConfigAtTemp({ config, rOem, bOem, bTest, tempC });
    if (Number.isFinite(tolPct) && tolPct > 0) {
      const band = computeToleranceBand(row, tolPct, rOem, bOem);
      if (band) {
        return { ...row, ...band };
      }
    }
    return row;
  });
}

/**
 * Evaluates non-blocking safety warnings for extreme enrichment or cold ECU readings.
 * @param {{ gainPct: number, testRows: Array<{ tempC: number, tEcuC: number }> }} params
 * @returns {Array<{ code: 'high_enrichment'|'low_ecu_temp', gainPct?: number, tempC?: number, tEcuC?: number }>}
 */
export function evaluateSafetyWarnings({ gainPct, testRows }) {
  const warnings = [];
  if (Number.isFinite(gainPct) && gainPct > SAFETY_LIMITS.highGainPct) {
    warnings.push({ code: 'high_enrichment', gainPct });
  }
  if (Array.isArray(testRows) && testRows.length > 0) {
    let coldest = testRows[0];
    for (let i = 1; i < testRows.length; i += 1) {
      if (testRows[i].tEcuC < coldest.tEcuC) {
        coldest = testRows[i];
      }
    }
    if (coldest.tEcuC < SAFETY_LIMITS.lowEcuTempC) {
      warnings.push({
        code: 'low_ecu_temp',
        tempC: coldest.tempC,
        tEcuC: coldest.tEcuC,
      });
    }
  }
  return warnings;
}

/**
 * Computes thermal drift statistics (min, max, and spread) across test rows.
 * @param {Array<{ tempC: number, enrichmentPct: number }>} rows
 * @returns {{ minPct: number, maxPct: number, driftPct: number, minTempC: number, maxTempC: number }}
 */
export function computeThermalDrift(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new RangeError('Cannot compute thermal drift from an empty table.');
  }
  let minRow = rows[0];
  let maxRow = rows[0];
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i].enrichmentPct < minRow.enrichmentPct) {
      minRow = rows[i];
    }
    if (rows[i].enrichmentPct > maxRow.enrichmentPct) {
      maxRow = rows[i];
    }
  }
  return {
    minPct: minRow.enrichmentPct,
    maxPct: maxRow.enrichmentPct,
    driftPct: maxRow.enrichmentPct - minRow.enrichmentPct,
    minTempC: minRow.tempC,
    maxTempC: maxRow.tempC,
  };
}

/**
 * Maps a numeric fuel gain percentage to a level band ID and whether it matches a preset.
 * @param {number} gainPct
 * @returns {{ exact: boolean, id: 'base'|'medium'|'balanced'|'power' }}
 */
export function getLevelBand(gainPct) {
  if (typeof gainPct === 'number' && Number.isFinite(gainPct)) {
    for (const level of ENRICHMENT_LEVELS) {
      if (Math.abs(gainPct - level.gain) < 0.15) {
        return { exact: true, id: level.id };
      }
    }
    if (gainPct < 5.8) return { exact: false, id: 'base' };
    if (gainPct < 6.9) return { exact: false, id: 'medium' };
    if (gainPct < 7.9) return { exact: false, id: 'balanced' };
    return { exact: false, id: 'power' };
  }
  return { exact: false, id: 'balanced' };
}

/**
 * Returns the default English textual description for a given enrichment percentage.
 * @param {number} gainPct
 * @returns {string}
 */
export function getLevelDescription(gainPct) {
  const band = getLevelBand(gainPct);
  const preset = ENRICHMENT_LEVELS.find((item) => item.id === band.id);
  if (!preset) {
    return 'Custom';
  }
  if (band.exact) {
    return `${preset.name} — ${preset.desc}`;
  }
  return `${preset.name} Level`;
}

/**
 * Finds the matching OEM preset ID for the provided R25 and Beta values, or 'custom'.
 * @param {number} rOem
 * @param {number} bOem
 * @returns {string}
 */
export function findMatchingPreset(rOem, bOem) {
  for (const preset of OEM_PRESETS) {
    if (
      preset.rOem !== null &&
      preset.bOem !== null &&
      Math.abs(preset.rOem - rOem) < 1e-6 &&
      Math.abs(preset.bOem - bOem) < 1e-6
    ) {
      return preset.id;
    }
  }
  return 'custom';
}

/**
 * Formats a resistance value with consistent decimal places.
 * @param {number|null|undefined} value
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatResistance(value, decimals = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  return value.toFixed(decimals);
}

/**
 * Formats a numeric value with an explicit + or - sign.
 * @param {number|null|undefined} value
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatSigned(value, decimals = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}`;
}

/**
 * Snaps a slider enrichment value to the nearest preset level if within threshold.
 * @param {number} rawGain
 * @param {number} [threshold=0.2]
 * @returns {{ value: number, snapped: boolean, presetId: string|null }}
 */
export function snapGainToPreset(rawGain, threshold = 0.2) {
  if (typeof rawGain !== 'number' || !Number.isFinite(rawGain)) {
    return { value: 7.2, snapped: false, presetId: null };
  }
  let nearest = ENRICHMENT_LEVELS[0];
  let minDist = Math.abs(rawGain - nearest.gain);
  for (let i = 1; i < ENRICHMENT_LEVELS.length; i += 1) {
    const dist = Math.abs(rawGain - ENRICHMENT_LEVELS[i].gain);
    if (dist < minDist) {
      minDist = dist;
      nearest = ENRICHMENT_LEVELS[i];
    }
  }
  if (minDist <= threshold + 1e-9) {
    return { value: nearest.gain, snapped: true, presetId: nearest.id };
  }
  return { value: Number(rawGain.toFixed(1)), snapped: false, presetId: null };
}

/**
 * Selects the closest commercial NTC Beta value from a list of market-available options,
 * breaking ties toward easier-to-source Betas (lower priority number).
 * @param {number} bIdeal
 * @param {readonly Array<{ value: number, priority?: number, availability?: string }>} [marketBetas=WIZARD_MARKET_BETAS]
 * @returns {{
 *   recommendedBeta: number,
 *   recommendedAvailability: string,
 *   easyBeta: number,
 *   isEasySame: boolean
 * }}
 */
export function recommendBetaForSensor(bIdeal, marketBetas = WIZARD_MARKET_BETAS) {
  assertFinitePositive(bIdeal, 'Ideal Beta');
  if (!Array.isArray(marketBetas) || marketBetas.length === 0) {
    throw new RangeError('marketBetas must contain at least one Beta option.');
  }

  let best = marketBetas[0];
  let bestDist = Math.abs(best.value - bIdeal);
  let bestPriority = best.priority ?? 99;

  for (let i = 1; i < marketBetas.length; i += 1) {
    const item = marketBetas[i];
    const dist = Math.abs(item.value - bIdeal);
    const priority = item.priority ?? 99;
    if (dist < bestDist - 1e-9 || (Math.abs(dist - bestDist) <= 1e-9 && priority < bestPriority)) {
      best = item;
      bestDist = dist;
      bestPriority = priority;
    }
  }

  const easyBeta = WIZARD_RULES.easyBeta;
  return {
    recommendedBeta: best.value,
    recommendedAvailability: best.availability ?? 'common',
    easyBeta,
    isEasySame: best.value === easyBeta,
  };
}

/**
 * Builds a complete, beginner-friendly replacement recommendation for the Guided Wizard.
 * Applies the single-vs-parallel error threshold and the balanced-pair ratio filter
 * with a safety fallback so accuracy is never sacrificed silently.
 * @param {{
 *   rOem: number,
 *   bOem: number,
 *   gainPct: number,
 *   seriesValues: readonly number[],
 *   preference?: 'simplest'|'single'|'precision',
 *   rules?: typeof WIZARD_RULES,
 *   marketBetas?: typeof WIZARD_MARKET_BETAS
 * }} params
 */
export function buildSimpleRecommendation({
  rOem,
  bOem,
  gainPct,
  seriesValues,
  preference = 'simplest',
  rules = WIZARD_RULES,
  marketBetas = WIZARD_MARKET_BETAS,
}) {
  assertFinitePositive(rOem, 'OEM R25');
  assertFinitePositive(bOem, 'OEM Beta');
  assertFinitePositive(gainPct, 'Fuel enrichment (%)');
  if (!Array.isArray(seriesValues) || seriesValues.length === 0) {
    throw new RangeError('seriesValues must contain at least one nominal resistance.');
  }

  const target = calculateTargetParams({ rOem, bOem, gainPct });
  const rTarget = target.rTarget;

  const normalizedValues = Array.from(
    new Set(
      seriesValues.map((val) => {
        assertFinitePositive(val, 'NTC series value');
        return val;
      })
    )
  ).sort((a, b) => a - b);

  const singles = [];
  const rawParallels = [];
  const balancedParallels = [];

  for (let i = 0; i < normalizedValues.length; i += 1) {
    const r1 = normalizedValues[i];
    singles.push({
      r1,
      r2: null,
      addonR25: r1,
      eqR25: r1,
      err: Math.abs(r1 - rTarget),
    });

    for (let j = i; j < normalizedValues.length; j += 1) {
      const r2 = normalizedValues[j];
      const parEq = (r1 * r2) / (r1 + r2);
      const candidate = {
        r1,
        r2,
        addonR25: parEq,
        eqR25: parEq,
        err: Math.abs(parEq - rTarget),
      };
      rawParallels.push(candidate);
      if (r2 / r1 <= rules.maxPairRatio + 1e-9) {
        balancedParallels.push(candidate);
      }
    }
  }

  singles.sort(compareCandidates);
  rawParallels.sort(compareCandidates);
  balancedParallels.sort(compareCandidates);

  const buildOption = (id, mode, candidate) => {
    const errPct = ((candidate.eqR25 - rTarget) / rTarget) * 100;
    const tEcu25 = temperatureFromResistance(candidate.eqR25, rOem, bOem);
    const actualGainPct = fuelEnrichmentPct(T_REF_C, tEcu25);
    const ratio = candidate.r2 !== null ? candidate.r2 / candidate.r1 : 1;
    const componentLabel = mode === 'replace_single'
      ? `1x ${formatNominal(candidate.r1)} kΩ`
      : `${formatNominal(candidate.r1)} kΩ // ${formatNominal(candidate.r2)} kΩ`;

    return {
      id,
      mode,
      r1: candidate.r1,
      r2: candidate.r2,
      addonR25: candidate.addonR25,
      eqR25: candidate.eqR25,
      errPct,
      severity: classifyErrorSeverity(errPct),
      actualGainPct,
      ratio,
      componentLabel,
    };
  };

  const singleOption = buildOption('replace_single', 'replace_single', singles[0]);
  const rawBestParOption = buildOption('replace_par_1', 'replace_parallel', rawParallels[0]);
  const rawSecondPar = rawParallels[1] ?? rawParallels[0];
  const balancedBestParOption = balancedParallels.length > 0
    ? buildOption('replace_par_1', 'replace_parallel', balancedParallels[0])
    : null;

  let parallelOption = rawBestParOption;
  let usedBalancedFilter = false;
  let usedUnbalancedFallback = false;

  const rawIsUnbalanced = rawBestParOption.ratio > rules.maxPairRatio + 1e-9;
  if (rawIsUnbalanced) {
    if (balancedBestParOption) {
      const absBalancedErr = Math.abs(balancedBestParOption.errPct);
      const absRawErr = Math.abs(rawBestParOption.errPct);
      const withinAbsLimit = absBalancedErr <= rules.maxBalancedPairErrPct + 1e-9;
      const withinDeltaLimit = (absBalancedErr - absRawErr) <= rules.maxBalancedErrorIncreasePct + 1e-9;

      if (withinAbsLimit && withinDeltaLimit) {
        parallelOption = balancedBestParOption;
        usedBalancedFilter = true;
      } else {
        parallelOption = rawBestParOption;
        usedUnbalancedFallback = true;
      }
    } else {
      parallelOption = rawBestParOption;
      usedUnbalancedFallback = true;
    }
  }

  // Decide which target config id matches in Advanced mode
  const matchesRawBestPar =
    parallelOption.mode === 'replace_parallel' &&
    parallelOption.r1 === rawParallels[0].r1 &&
    parallelOption.r2 === rawParallels[0].r2;
  const matchesSecondPar =
    parallelOption.mode === 'replace_parallel' &&
    parallelOption.r1 === rawSecondPar.r1 &&
    parallelOption.r2 === rawSecondPar.r2;

  let recommended;
  let alternative;
  if (preference === 'single') {
    recommended = singleOption;
    alternative = parallelOption;
  } else if (preference === 'precision') {
    recommended = parallelOption;
    alternative = singleOption;
  } else if (Math.abs(singleOption.errPct) <= rules.singleErrThresholdPct + 1e-9) {
    recommended = singleOption;
    alternative = parallelOption;
  } else {
    recommended = parallelOption;
    alternative = singleOption;
  }

  let advancedConfigId = recommended.id;
  let requiresCustomSim = false;
  if (recommended.mode === 'replace_parallel') {
    if (matchesRawBestPar) {
      advancedConfigId = 'replace_par_1';
    } else if (matchesSecondPar) {
      advancedConfigId = 'replace_par_2';
    } else {
      advancedConfigId = 'custom_sim';
      requiresCustomSim = true;
    }
  }

  const betaChoice = recommendBetaForSensor(target.bIdeal, marketBetas);

  const evalBetaProfile = (betaVal) => {
    const rows = generateTestTable({
      config: recommended,
      rOem,
      bOem,
      bTest: betaVal,
    });
    const drift = computeThermalDrift(rows);
    const row20 = evaluateConfigAtTemp({ config: recommended, rOem, bOem, bTest: betaVal, tempC: 20 });
    const row25 = evaluateConfigAtTemp({ config: recommended, rOem, bOem, bTest: betaVal, tempC: 25 });
    return {
      beta: betaVal,
      rows,
      drift,
      bench20: row20,
      bench25: row25,
    };
  };

  const recommendedBetaEval = evalBetaProfile(betaChoice.recommendedBeta);
  const easyBetaEval = betaChoice.isEasySame
    ? recommendedBetaEval
    : evalBetaProfile(betaChoice.easyBeta);

  const warnings = evaluateSafetyWarnings({
    gainPct,
    testRows: recommendedBetaEval.rows,
  });

  return {
    target,
    preference,
    recommended,
    alternative,
    singleOption,
    parallelOption,
    rawBestParOption,
    usedBalancedFilter,
    usedUnbalancedFallback,
    advancedConfigId,
    requiresCustomSim,
    betaChoice,
    recommendedBetaEval,
    easyBetaEval,
    warnings,
    rules,
  };
}
