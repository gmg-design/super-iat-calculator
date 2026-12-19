import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ENRICHMENT_LEVELS,
  INPUT_LIMITS,
  OEM_PRESET_GROUPS,
  OEM_PRESETS,
  SERIES_CATALOG,
  TEST_TEMPERATURES_C,
} from '../js/constants.js';
import { TRANSLATIONS, detectBrowserLang, getPresetGroupLabel, getPresetShortName, normalizeLang, t } from '../js/i18n.js';
import {
  buildCustomConfig,
  calculateTargetParams,
  classifyErrorSeverity,
  computeThermalDrift,
  computeToleranceBand,
  deriveOemFromTwoPoints,
  deriveR25FromMeasurement,
  evaluateConfigAtTemp,
  evaluateSafetyWarnings,
  findBestCombinations,
  findMatchingPreset,
  generateTestTable,
  getLevelBand,
  ntcResistance,
  recommendBetaForSensor,
  buildSimpleRecommendation,
  snapGainToPreset,
  temperatureFromResistance,
  validateCalculatorInputs,
} from '../js/physics.js';

test('calculateTargetParams matches BMW 5.0 kΩ / 3960 K / +7.2% reference values', () => {
  const target = calculateTargetParams({ rOem: 5.0, bOem: 3960, gainPct: 7.2 });
  assert.ok(Math.abs(target.rTarget - 13.01) < 0.01);
  assert.equal(target.bIdeal, 4245);
  assert.ok(Math.abs(target.deltaTC - (-20.03)) < 0.02);
  assert.ok(Math.abs(target.afr - 13.71) < 0.01);
  assert.ok(Math.abs(target.rSeries - 8.01) < 0.01);
});

test('calculateTargetParams matches Ducati 2.2 kΩ / 3900 K / +6.5% reference values', () => {
  const target = calculateTargetParams({ rOem: 2.2, bOem: 3900, gainPct: 6.5 });
  assert.ok(Math.abs(target.rTarget - 5.1485) < 0.005);
  assert.equal(target.bIdeal, 4154);
});

test('deriveR25FromMeasurement performs exact round-trip across ambient temperatures', () => {
  const r25True = 5.0;
  const bOem = 3960;
  for (const tempC of [5, 18.5, 25, 37]) {
    const measured = ntcResistance(r25True, bOem, tempC);
    const derived = deriveR25FromMeasurement(measured, tempC, bOem);
    assert.ok(Math.abs(derived - r25True) < 1e-12, `Failed round-trip at ${tempC}°C`);
  }

  assert.throws(() => deriveR25FromMeasurement(0.01, 25, 3960), RangeError);
  assert.throws(() => deriveR25FromMeasurement(5.0, -40, 3960), RangeError);
  assert.throws(() => deriveR25FromMeasurement(5.0, 110, 3960), RangeError);
  assert.throws(() => deriveR25FromMeasurement(5.0, 25, 1000), RangeError);
});

test('flat enrichment invariance holds across 0°C–40°C when B = B_oem * k_fuel and R25 = R_target', () => {
  const rOem = 5.0;
  const bOem = 3960;
  const gainPct = 7.2;
  const target = calculateTargetParams({ rOem, bOem, gainPct });
  const bTestExact = bOem * target.kFuel;

  const exactConfig = { mode: 'replace_single', r1: target.rTarget, r2: null };
  for (const tempC of [0, 25, 40]) {
    const row = evaluateConfigAtTemp({
      config: exactConfig,
      rOem,
      bOem,
      bTest: bTestExact,
      tempC,
    });
    assert.ok(Math.abs(row.enrichmentPct - gainPct) < 1e-9, `Drift at ${tempC}°C: ${row.enrichmentPct}`);
  }

  const rows = generateTestTable({
    config: exactConfig,
    rOem,
    bOem,
    bTest: bTestExact,
    temps: TEST_TEMPERATURES_C,
  });
  const drift = computeThermalDrift(rows);
  assert.ok(drift.driftPct < 1e-9);
});

test('findBestCombinations returns the 4 internal replacement options with consistent R25', () => {
  const target = calculateTargetParams({ rOem: 5.0, bOem: 3960, gainPct: 7.2 });
  const configs = findBestCombinations({
    rOem: 5.0,
    bOem: 3960,
    rTarget: target.rTarget,
    seriesValues: SERIES_CATALOG.commercial.values,
  });

  assert.deepEqual(
    configs.map((c) => c.id),
    ['replace_par_1', 'replace_par_2', 'replace_ser_1', 'replace_single']
  );

  // Best commercial parallel for 13.01 kΩ is 18 kΩ // 47 kΩ = 13.0154 kΩ
  assert.equal(configs[0].r1, 18);
  assert.equal(configs[0].r2, 47);

  for (const cfg of configs) {
    assert.ok(Number.isFinite(cfg.eqR25) && cfg.eqR25 > 0);
    assert.ok(Number.isFinite(cfg.actualGainPct));
    assert.ok(['ok', 'warn', 'high'].includes(cfg.severity));
    if (cfg.r2 !== null) {
      assert.ok(cfg.r1 <= cfg.r2, `Expected r1 <= r2 for ${cfg.id}`);
    }

    if (cfg.mode === 'replace_parallel') {
      assert.ok(Math.abs(cfg.eqR25 - (cfg.r1 * cfg.r2) / (cfg.r1 + cfg.r2)) < 1e-12);
    } else if (cfg.mode === 'replace_series') {
      assert.ok(Math.abs(cfg.eqR25 - (cfg.r1 + cfg.r2)) < 1e-12);
    } else if (cfg.mode === 'replace_single') {
      assert.equal(cfg.eqR25, cfg.r1);
    } else if (cfg.mode === 'external_series_parallel') {
      const addon = (cfg.r1 * cfg.r2) / (cfg.r1 + cfg.r2);
      assert.ok(Math.abs(cfg.eqR25 - (5.0 + addon)) < 1e-12);
    } else if (cfg.mode === 'external_series_single') {
      assert.ok(Math.abs(cfg.eqR25 - (5.0 + cfg.r1)) < 1e-12);
    }
  }
});

test('external series evaluation combines bOem for OEM IAT and bTest for added NTCs', () => {
  const rOem = 5.0;
  const bOem = 3960;
  const bTest = 4250;

  const parConfig = { mode: 'external_series_parallel', r1: 10, r2: 39 };
  const singleConfig = { mode: 'external_series_single', r1: 8.2, r2: null };

  for (const tempC of [0, 25, 40]) {
    const expectedOem = ntcResistance(rOem, bOem, tempC);

    const parRow = evaluateConfigAtTemp({ config: parConfig, rOem, bOem, bTest, tempC });
    const r1T = ntcResistance(10, bTest, tempC);
    const r2T = ntcResistance(39, bTest, tempC);
    const expectedAddonPar = (r1T * r2T) / (r1T + r2T);
    assert.ok(Math.abs(parRow.rTotal - (expectedOem + expectedAddonPar)) < 1e-12);

    const singleRow = evaluateConfigAtTemp({ config: singleConfig, rOem, bOem, bTest, tempC });
    const expectedAddonSingle = ntcResistance(8.2, bTest, tempC);
    assert.ok(Math.abs(singleRow.rTotal - (expectedOem + expectedAddonSingle)) < 1e-12);
  }
});

test('classifyErrorSeverity handles positive, negative, boundary, and NaN values', () => {
  assert.equal(classifyErrorSeverity(0), 'ok');
  assert.equal(classifyErrorSeverity(2.0), 'ok');
  assert.equal(classifyErrorSeverity(-2.0), 'ok');
  assert.equal(classifyErrorSeverity(2.01), 'warn');
  assert.equal(classifyErrorSeverity(5.0), 'warn');
  assert.equal(classifyErrorSeverity(-5.01), 'high');
  assert.equal(classifyErrorSeverity(Number.NaN), 'high');
});

test('validation and physics domain assertions guard negative, zero, and NaN inputs', () => {
  const validRes = validateCalculatorInputs({ rOem: 5.0, bOem: 3960, gainPct: 7.2, bTest: 4250 });
  assert.equal(validRes.valid, true);
  assert.equal(validRes.errors.length, 0);

  const invalidRes = validateCalculatorInputs({
    rOem: -5,
    bOem: Number.NaN,
    gainPct: 0,
    bTest: INPUT_LIMITS.bTestMax + 100,
  });
  assert.equal(invalidRes.valid, false);
  assert.deepEqual(
    invalidRes.errors.map((e) => e.field),
    ['rOem', 'bOem', 'gainPct', 'bTest']
  );

  assert.throws(() => ntcResistance(0, 3960, 25), RangeError);
  assert.throws(() => ntcResistance(5, -100, 25), RangeError);
  assert.throws(() => ntcResistance(5, 3960, -280), RangeError);
  assert.throws(() => temperatureFromResistance(0, 5, 3960), RangeError);
  assert.throws(() => calculateTargetParams({ rOem: -1, bOem: 3960, gainPct: 7.2 }), RangeError);
  assert.throws(() => calculateTargetParams({ rOem: 5, bOem: 3960, gainPct: 0 }), RangeError);
});

test('preset matching, level bands, and resistor series integrity', () => {
  assert.equal(findMatchingPreset(5.0, 3960), 'bmw');
  assert.equal(findMatchingPreset(2.2, 3900), 'italian_ktm');
  assert.equal(findMatchingPreset(4.7, 3960), 'custom');

  for (const level of ENRICHMENT_LEVELS) {
    const band = getLevelBand(level.gain);
    assert.equal(band.exact, true);
    assert.equal(band.id, level.id);
  }
  assert.equal(getLevelBand(5.2).exact, false);
  assert.ok(OEM_PRESETS.some((p) => p.id === 'custom'));
  assert.equal(new Set(OEM_PRESETS.map((p) => p.id)).size, OEM_PRESETS.length);
  const groupIds = new Set(OEM_PRESET_GROUPS.map((g) => g.id));
  for (const preset of OEM_PRESETS) {
    assert.ok(groupIds.has(preset.group), `Preset ${preset.id} has unknown group ${preset.group}`);
    if (preset.rOem !== null) {
      assert.ok(preset.rOem >= INPUT_LIMITS.rOemMin && preset.rOem <= INPUT_LIMITS.rOemMax);
      assert.ok(preset.bOem >= INPUT_LIMITS.bOemMin && preset.bOem <= INPUT_LIMITS.bOemMax);
    }
  }
  assert.equal(findMatchingPreset(2.04, 3450), 'bosch_039');
  assert.equal(findMatchingPreset(2.75, 3975), 'gm_delphi');
  assert.ok(getPresetGroupLabel('it', 'european').includes('Europee'));

  for (const [key, series] of Object.entries(SERIES_CATALOG)) {
    const vals = series.values;
    assert.ok(vals.length > 0, `${key} should not be empty`);
    assert.equal(new Set(vals).size, vals.length, `${key} contains duplicates`);
    for (let i = 1; i < vals.length; i += 1) {
      assert.ok(vals[i] > vals[i - 1], `${key} not strictly ascending at index ${i}`);
    }
    if (key === 'e6') {
      for (const required of [1.0, 4.7, 15.0, 100.0]) {
        assert.ok(vals.includes(required), `${key} missing ${required} kΩ`);
      }
    } else {
      for (const required of [1.2, 1.8, 180.0]) {
        assert.ok(vals.includes(required), `${key} missing ${required} kΩ`);
      }
    }
  }
});

test('EN and IT translations have 100% key parity and safe interpolation', () => {
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  const itKeys = Object.keys(TRANSLATIONS.it).sort();
  assert.deepEqual(enKeys, itKeys);

  assert.equal(normalizeLang('en-US'), 'en');
  assert.equal(normalizeLang('it-IT'), 'it');
  assert.equal(normalizeLang('fr'), 'en');
  assert.equal(detectBrowserLang(['it-IT', 'en-US']), 'it');
  assert.equal(detectBrowserLang(['it-CH']), 'it');
  assert.equal(detectBrowserLang([], 'it'), 'it');
  assert.equal(detectBrowserLang(['en-US', 'it-IT']), 'en');
  assert.equal(detectBrowserLang(['fr-FR', 'de-DE']), 'en');
  assert.equal(detectBrowserLang([], ''), 'en');
  assert.equal(t('it', 'deriveSuccess', { r25: '5.00', preset: 'BMW Motorrad' }).includes('5.00'), true);
  assert.equal(getPresetShortName('en', 'custom'), 'Custom');
  assert.equal(getPresetShortName('it', 'custom'), 'Personalizzato');
  assert.equal(getPresetShortName('it', 'bmw'), 'BMW Motorrad');
  assert.ok(TRANSLATIONS.en.shareUrlUpdated);
  assert.ok(TRANSLATIONS.it.shareUrlUpdated);
});

test('snapGainToPreset snaps touch and pointer drags onto preset detents while allowing breakaway', () => {
  assert.deepEqual(snapGainToPreset(5.0, 0.25), { value: 5.0, snapped: true, presetId: 'base' });
  assert.deepEqual(snapGainToPreset(6.75, 0.25), { value: 6.5, snapped: true, presetId: 'medium' });
  assert.deepEqual(snapGainToPreset(6.95, 0.25), { value: 7.2, snapped: true, presetId: 'balanced' });
  assert.deepEqual(snapGainToPreset(8.3, 0.25), { value: 8.5, snapped: true, presetId: 'power' });

  // Breakaway region between 6.5 and 7.2 remains reachable even on touch radius 0.25
  assert.deepEqual(snapGainToPreset(6.8, 0.25), { value: 6.8, snapped: false, presetId: null });
  assert.deepEqual(snapGainToPreset(6.9, 0.25), { value: 6.9, snapped: false, presetId: null });

  // Tighter mouse radius 0.15 snaps closer and lets 6.7 pass freely
  assert.deepEqual(snapGainToPreset(6.64, 0.15), { value: 6.5, snapped: true, presetId: 'medium' });
  assert.deepEqual(snapGainToPreset(6.7, 0.15), { value: 6.7, snapped: false, presetId: null });

  // Non-finite fallback
  assert.deepEqual(snapGainToPreset(Number.NaN), { value: 7.2, snapped: false, presetId: null });
});

test('deriveOemFromTwoPoints recovers exact R25 and Beta and guards invalid pairs', () => {
  const r25True = 5.0;
  const bTrue = 3960;
  const r1 = ntcResistance(r25True, bTrue, 5.0);
  const r2 = ntcResistance(r25True, bTrue, 35.0);
  const res = deriveOemFromTwoPoints(r1, 5.0, r2, 35.0);
  assert.ok(Math.abs(res.r25 - r25True) < 1e-10);
  assert.equal(res.beta, bTrue);

  // Equal / too-close temperatures rejected
  assert.throws(() => deriveOemFromTwoPoints(5.0, 25.0, 4.9, 25.5), RangeError);
  // Inverted NTC readings (resistance rises with temperature) rejected
  assert.throws(() => deriveOemFromTwoPoints(5.0, 10.0, 10.0, 30.0), RangeError);
});

test('buildCustomConfig supports all 5 topologies and normalizes pair order', () => {
  const target = calculateTargetParams({ rOem: 5.0, bOem: 3960, gainPct: 7.2 });

  const par = buildCustomConfig({
    mode: 'replace_parallel',
    r1: 47,
    r2: 18,
    rOem: 5.0,
    bOem: 3960,
    rTarget: target.rTarget,
  });
  assert.equal(par.id, 'custom_sim');
  assert.equal(par.r1, 18);
  assert.equal(par.r2, 47);
  assert.ok(Math.abs(par.eqR25 - (18 * 47) / (18 + 47)) < 1e-12);

  const serExt = buildCustomConfig({
    mode: 'external_series_single',
    r1: 8.2,
    rOem: 5.0,
    bOem: 3960,
    rTarget: target.rTarget,
  });
  assert.ok(Math.abs(serExt.eqR25 - 13.2) < 1e-12);

  assert.throws(
    () => buildCustomConfig({ mode: 'replace_parallel', r1: 10, r2: null, rOem: 5, bOem: 3960, rTarget: 13 }),
    RangeError
  );
});

test('computeToleranceBand and evaluateSafetyWarnings compute expected bounds and alerts', () => {
  const row = evaluateConfigAtTemp({
    config: { mode: 'replace_single', r1: 13.0, r2: null },
    rOem: 5.0,
    bOem: 3960,
    bTest: 4250,
    tempC: 25,
  });
  const band = computeToleranceBand(row, 5, 5.0, 3960);
  assert.ok(band.rMin < row.rTotal && band.rMax > row.rTotal);
  assert.ok(band.gainMinPct < row.enrichmentPct && band.gainMaxPct > row.enrichmentPct);
  assert.equal(computeToleranceBand(row, 0, 5.0, 3960), null);

  const rowsWithTol = generateTestTable({
    config: { mode: 'replace_single', r1: 13.0, r2: null },
    rOem: 5.0,
    bOem: 3960,
    bTest: 4250,
    tolPct: 1,
  });
  assert.ok(Number.isFinite(rowsWithTol[0].rMin) && Number.isFinite(rowsWithTol[0].rMax));

  const warnings = evaluateSafetyWarnings({
    gainPct: 12.0,
    testRows: [{ tempC: 0, tEcuC: -28.4 }],
  });
  assert.deepEqual(
    warnings.map((w) => w.code),
    ['high_enrichment', 'low_ecu_temp']
  );

  const safeWarnings = evaluateSafetyWarnings({
    gainPct: 7.2,
    testRows: [{ tempC: 0, tEcuC: -18.0 }],
  });
  assert.equal(safeWarnings.length, 0);
});

test('recommendBetaForSensor picks closest commercial Beta and reports easy 3950K alternative', () => {
  const high = recommendBetaForSensor(4245);
  assert.equal(high.recommendedBeta, 4250);
  assert.equal(high.easyBeta, 3950);
  assert.equal(high.isEasySame, false);

  const easy = recommendBetaForSensor(3940);
  assert.equal(easy.recommendedBeta, 3950);
  assert.equal(easy.isEasySame, true);

  const low = recommendBetaForSensor(3500);
  assert.equal(low.recommendedBeta, 3435);
  assert.equal(low.isEasySame, false);

  // Tie-break prefers easier 3950 over 3977 (distance 13.5 each from 3963.5)
  const tie = recommendBetaForSensor(3963.5);
  assert.equal(tie.recommendedBeta, 3950);
});

test('buildSimpleRecommendation handles single threshold, balanced pair filter, and safety fallback', () => {
  const commercial = SERIES_CATALOG.commercial.values;

  // BMW (5.0k / 3960K / +7.2%): best single is >2% off -> recommends parallel 18k//47k, Beta 4250K
  const bmw = buildSimpleRecommendation({
    rOem: 5.0,
    bOem: 3960,
    gainPct: 7.2,
    seriesValues: commercial,
  });
  assert.equal(bmw.recommended.mode, 'replace_parallel');
  assert.equal(bmw.recommended.r1, 18);
  assert.equal(bmw.recommended.r2, 47);
  assert.equal(bmw.betaChoice.recommendedBeta, 4250);
  assert.equal(bmw.usedBalancedFilter, false);
  assert.equal(bmw.usedUnbalancedFallback, false);
  assert.equal(bmw.advancedConfigId, 'replace_par_1');
  assert.equal(bmw.requiresCustomSim, false);

  // Ducati/KTM (2.2k / 3900K / +7.2%): single 5.6k is within ±2% -> simplest picks single
  const ducati = buildSimpleRecommendation({
    rOem: 2.2,
    bOem: 3900,
    gainPct: 7.2,
    seriesValues: commercial,
  });
  assert.equal(ducati.recommended.mode, 'replace_single');
  assert.equal(ducati.recommended.r1, 5.6);
  assert.equal(ducati.advancedConfigId, 'replace_single');

  // Preference 'precision' on Ducati picks parallel instead of single
  const ducatiPrec = buildSimpleRecommendation({
    rOem: 2.2,
    bOem: 3900,
    gainPct: 7.2,
    seriesValues: commercial,
    preference: 'precision',
  });
  assert.equal(ducatiPrec.recommended.mode, 'replace_parallel');

  // Bosch 039 (2.04k / 3450K / +7.2%): single 4.7k within ±2%, Beta 3950K (easy)
  const bosch039 = buildSimpleRecommendation({
    rOem: 2.04,
    bOem: 3450,
    gainPct: 7.2,
    seriesValues: commercial,
  });
  assert.equal(bosch039.recommended.mode, 'replace_single');
  assert.equal(bosch039.recommended.r1, 4.7);
  assert.equal(bosch039.betaChoice.recommendedBeta, 3950);
  assert.equal(bosch039.betaChoice.isEasySame, true);

  // JP Denso (2.5k / 3950K / +7.2%): raw best is 6.8k//150k (ratio > 22); balanced filter picks ratio <= 10 safely
  const jp = buildSimpleRecommendation({
    rOem: 2.5,
    bOem: 3950,
    gainPct: 7.2,
    seriesValues: commercial,
    preference: 'precision',
  });
  assert.equal(jp.rawBestParOption.r1, 6.8);
  assert.equal(jp.rawBestParOption.r2, 150);
  assert.equal(jp.usedBalancedFilter, true);
  assert.equal(jp.usedUnbalancedFallback, false);
  assert.ok(jp.recommended.r2 / jp.recommended.r1 <= 10.0);
  assert.ok(Math.abs(jp.recommended.errPct) <= 2.0);
  assert.equal(jp.requiresCustomSim, true);
  assert.equal(jp.advancedConfigId, 'custom_sim');

  // BMW on E6 catalog (used by Guided Wizard) picks widely stocked 15k // 100k (+0.26%)
  const bmwE6 = buildSimpleRecommendation({
    rOem: 5.0,
    bOem: 3960,
    gainPct: 7.2,
    seriesValues: SERIES_CATALOG.e6.values,
  });
  assert.equal(bmwE6.recommended.mode, 'replace_parallel');
  assert.equal(bmwE6.recommended.r1, 15);
  assert.equal(bmwE6.recommended.r2, 100);
  assert.ok(Math.abs(bmwE6.recommended.errPct) < 0.3);

  // Safety fallback: force tiny balanced series where no pair with r2/r1 <= 10 gets within 2%
  const fallback = buildSimpleRecommendation({
    rOem: 2.5,
    bOem: 3950,
    gainPct: 7.2,
    seriesValues: [6.8, 150.0],
    preference: 'precision',
  });
  assert.equal(fallback.usedBalancedFilter, false);
  assert.equal(fallback.usedUnbalancedFallback, true);
  assert.equal(fallback.recommended.r1, 6.8);
  assert.equal(fallback.recommended.r2, 150);
});
