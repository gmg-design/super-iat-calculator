/**
 * Thermodynamic engine and NTC combination solver for motorcycle IAT sensors.
 * All functions are pure, deterministic, and have zero DOM dependencies.
 */

import {
  ENRICHMENT_LEVELS,
  INPUT_LIMITS,
  KELVIN_OFFSET,
  OEM_PRESETS,
  STOICH_AFR,
  T_REF_C,
  T_REF_K,
  TEST_TEMPERATURES_C,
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
 * Solves the 6 best commercial NTC combinations for internal replacement or external series wiring.
 * @param {{
 *   rOem: number,
 *   bOem: number,
 *   rTarget: number,
 *   rSeries: number,
 *   seriesValues: readonly number[]
 * }} params
 * @returns {Array<{
 *   id: string,
 *   title: string,
 *   shortTitle: string,
 *   mode: 'replace_parallel'|'replace_series'|'replace_single'|'external_series_parallel'|'external_series_single',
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
export function findBestCombinations({ rOem, bOem, rTarget, rSeries, seriesValues }) {
  assertFinitePositive(rOem, 'OEM R25');
  assertFinitePositive(bOem, 'OEM Beta');
  assertFinitePositive(rTarget, 'Target resistance');
  if (typeof rSeries !== 'number' || !Number.isFinite(rSeries) || rSeries < 0) {
    throw new RangeError('rSeries must be a finite number >= 0.');
  }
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
  const extSeriesParallels = [];
  const extSeriesSingles = [];

  for (let i = 0; i < normalizedValues.length; i += 1) {
    const r1 = normalizedValues[i];

    singles.push({
      r1,
      r2: null,
      addonR25: r1,
      eqR25: r1,
      err: Math.abs(r1 - rTarget),
    });

    extSeriesSingles.push({
      r1,
      r2: null,
      addonR25: r1,
      eqR25: rOem + r1,
      err: Math.abs(r1 - rSeries),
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

      extSeriesParallels.push({
        r1,
        r2,
        addonR25: parEq,
        eqR25: rOem + parEq,
        err: Math.abs(parEq - rSeries),
      });
    }
  }

  singles.sort(compareCandidates);
  parallels.sort(compareCandidates);
  seriesPairs.sort(compareCandidates);
  extSeriesParallels.sort(compareCandidates);
  extSeriesSingles.sort(compareCandidates);

  const bestPar = parallels[0];
  const secondPar = parallels[1] ?? parallels[0];
  const bestSer = seriesPairs[0];
  const bestSingle = singles[0];
  const bestExtPar = extSeriesParallels[0];
  const bestExtSingle = extSeriesSingles[0];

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
    buildConfig({
      id: 'ext_ser_par',
      title: '5. External Module in SERIES with OEM IAT (2 NTCs Parallel)',
      shortTitle: 'Ext. Series (2 NTC)',
      mode: 'external_series_parallel',
      candidate: bestExtPar,
      componentLabel: `OEM IAT + (${formatNominal(bestExtPar.r1)} kΩ // ${formatNominal(bestExtPar.r2)} kΩ = ${bestExtPar.addonR25.toFixed(2)} kΩ)`,
    }),
    buildConfig({
      id: 'ext_ser_single',
      title: '6. External Module in SERIES with OEM IAT (Single NTC)',
      shortTitle: 'Ext. Series (1 NTC)',
      mode: 'external_series_single',
      candidate: bestExtSingle,
      componentLabel: `OEM IAT + 1x ${formatNominal(bestExtSingle.r1)} kΩ`,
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
 * Generates the multimeter bench verification table across a list of temperatures.
 * @param {{
 *   config: { mode: string, r1: number, r2: number|null },
 *   rOem: number,
 *   bOem: number,
 *   bTest: number,
 *   temps?: readonly number[]
 * }} params
 */
export function generateTestTable({ config, rOem, bOem, bTest, temps = TEST_TEMPERATURES_C }) {
  if (!Array.isArray(temps) || temps.length === 0) {
    throw new RangeError('Test temperature list cannot be empty.');
  }
  return temps.map((tempC) => evaluateConfigAtTemp({ config, rOem, bOem, bTest, tempC }));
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
