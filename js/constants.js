/**
 * Physical constants, OEM manufacturer presets, NTC resistor series catalogs, and input limits.
 * Pure module with zero DOM dependencies.
 */

export const T_REF_C = 25.0;
export const KELVIN_OFFSET = 273.15;
export const T_REF_K = T_REF_C + KELVIN_OFFSET; // 298.15 K
export const STOICH_AFR = 14.7;

export const INPUT_LIMITS = Object.freeze({
  rOemMin: 0.2,
  rOemMax: 100.0,
  bOemMin: 2000,
  bOemMax: 6000,
  gainMin: 1.0,
  gainMax: 15.0,
  bTestMin: 2000,
  bTestMax: 6000,
  measRMin: 0.05,
  measRMax: 500.0,
  measTMin: -30.0,
  measTMax: 100.0,
});

export const OEM_PRESETS = Object.freeze([
  Object.freeze({
    id: 'bmw',
    label: 'BMW Motorrad (F800GS, R1200, K1200/1300) — 5.0 kΩ / B=3960K',
    shortName: 'BMW Motorrad',
    rOem: 5.0,
    bOem: 3960,
  }),
  Object.freeze({
    id: 'italian_ktm',
    label: 'Ducati / KTM / Moto Guzzi / Aprilia (Marelli/Bosch) — 2.2 kΩ / B=3900K',
    shortName: 'Ducati / KTM / Guzzi / Aprilia',
    rOem: 2.2,
    bOem: 3900,
  }),
  Object.freeze({
    id: 'jp_denso',
    label: 'Honda / Yamaha / Kawasaki (Denso/Keihin) — 2.5 kΩ / B=3950K',
    shortName: 'Honda / Yamaha / Kawasaki',
    rOem: 2.5,
    bOem: 3950,
  }),
  Object.freeze({
    id: 'suzuki_triumph',
    label: 'Suzuki / Triumph — 3.3 kΩ / B=3950K',
    shortName: 'Suzuki / Triumph',
    rOem: 3.3,
    bOem: 3950,
  }),
  Object.freeze({
    id: 'industrial_10k',
    label: 'Industrial / Custom Sensors — 10.0 kΩ / B=3950K',
    shortName: 'Custom 10 kΩ',
    rOem: 10.0,
    bOem: 3950,
  }),
  Object.freeze({
    id: 'custom',
    label: 'Custom (Manual / Measured)',
    shortName: 'Custom',
    rOem: null,
    bOem: null,
  }),
]);

export const ENRICHMENT_LEVELS = Object.freeze([
  Object.freeze({ id: 'base', name: 'Base', gain: 5.0, desc: '100% Stock Bike' }),
  Object.freeze({ id: 'medium', name: 'Medium', gain: 6.5, desc: 'Homologated Exhaust' }),
  Object.freeze({ id: 'balanced', name: 'Balanced', gain: 7.2, desc: 'Standard / Full Range' }),
  Object.freeze({ id: 'power', name: 'Power', gain: 8.5, desc: 'Exhaust + Race Filter' }),
]);

export const BETA_PRESETS = Object.freeze([
  Object.freeze({ id: 'ideal', value: null, label: 'Calculated Ideal Beta (Flat Curve)' }),
  Object.freeze({ id: '4250', value: 4250, label: 'B = 4250 K (Ideal Spec)' }),
  Object.freeze({ id: '4100', value: 4100, label: 'B = 4100 K (Industrial TDK / EPCOS)' }),
  Object.freeze({ id: '3977', value: 3977, label: 'B = 3977 K (Vishay NTCLE100E3)' }),
  Object.freeze({ id: '3950', value: 3950, label: 'B = 3950 K (Commercial Standard)' }),
  Object.freeze({ id: '3900', value: 3900, label: 'B = 3900 K (Bosch / Marelli)' }),
  Object.freeze({ id: 'custom', value: null, label: 'Custom...' }),
]);

export const SERIES_CATALOG = Object.freeze({
  commercial: Object.freeze({
    id: 'commercial',
    label: 'Commercial NTCs (Full E12 + 2k/5k/20k/50k/200k)',
    values: Object.freeze([
      1.0, 1.2, 1.5, 1.8, 2.0, 2.2, 2.7, 3.3, 3.9, 4.7, 5.0, 5.6, 6.8, 8.2,
      10.0, 12.0, 15.0, 18.0, 20.0, 22.0, 27.0, 33.0, 39.0, 47.0, 50.0, 56.0,
      68.0, 82.0, 100.0, 120.0, 150.0, 180.0, 200.0, 220.0,
    ]),
  }),
  e12: Object.freeze({
    id: 'e12',
    label: 'Full E12 Series + 5 kΩ',
    values: Object.freeze([
      1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.0, 5.6, 6.8, 8.2, 10.0,
      12.0, 15.0, 18.0, 22.0, 27.0, 33.0, 39.0, 47.0, 56.0, 68.0, 82.0, 100.0,
      120.0, 150.0, 180.0, 220.0,
    ]),
  }),
  e24: Object.freeze({
    id: 'e24',
    label: 'Extended E24 Series (+ 5k / 50k)',
    values: Object.freeze([
      1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9,
      4.3, 4.7, 5.0, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1, 10.0, 11.0, 12.0, 13.0,
      15.0, 16.0, 18.0, 20.0, 22.0, 24.0, 27.0, 30.0, 33.0, 36.0, 39.0, 43.0,
      47.0, 50.0, 51.0, 56.0, 62.0, 68.0, 75.0, 82.0, 91.0, 100.0, 110.0, 120.0,
      130.0, 150.0, 160.0, 180.0, 200.0, 220.0,
    ]),
  }),
});

export const TEST_TEMPERATURES_C = Object.freeze([
  0, 5, 10, 15, 18, 19, 20, 21, 22, 23, 24, 25, 28, 30, 35, 40,
]);

export const HIGHLIGHT_TEMPERATURES_C = new Set([20, 21, 25]);

export const DEFAULT_STATE = Object.freeze({
  lang: 'en',
  presetId: 'bmw',
  rOem: 5.0,
  bOem: 3960,
  gainPct: 7.2,
  seriesKey: 'commercial',
  selectedConfigId: 'replace_par_1',
  betaPreset: '4250',
  bTestCustom: 4250,
  chartMode: 'enrichment',
});
