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

export const OEM_PRESET_GROUPS = Object.freeze([
  Object.freeze({ id: 'european', label: 'European / BMW / Marelli / Bosch' }),
  Object.freeze({ id: 'japanese', label: 'Japanese / Triumph / Denso / Keihin' }),
  Object.freeze({ id: 'universal', label: 'Aftermarket / Industrial / Custom' }),
]);

export const OEM_PRESETS = Object.freeze([
  // European / BMW / Marelli / Bosch
  Object.freeze({
    id: 'bmw',
    group: 'european',
    label: 'BMW Motorrad (F800GS, R1200, K1200/1300) — 5.0 kΩ / B=3960K',
    shortName: 'BMW Motorrad',
    rOem: 5.0,
    bOem: 3960,
    oemCodes: Object.freeze([
      'BMW 13621739510',
      'BMW 13629899008',
    ]),
  }),
  Object.freeze({
    id: 'italian_ktm',
    group: 'european',
    label: 'Ducati / KTM / Moto Guzzi / Aprilia (Marelli/Bosch) — 2.2 kΩ / B=3900K',
    shortName: 'Ducati / KTM / Guzzi / Aprilia',
    rOem: 2.2,
    bOem: 3900,
    oemCodes: Object.freeze([
      'Ducati 55240121A',
      'Aprilia AP8124852',
      'Moto Guzzi GU30729330',
      'Marelli 219244250500',
      'KTM 61041080000',
      'KTM 60041080000',
    ]),
  }),
  Object.freeze({
    id: 'marelli_ats',
    group: 'european',
    label: 'Magneti Marelli ATS04 / ATS05 (Ducati / Aprilia / MV) — 3.0 kΩ / B=4040K',
    shortName: 'Marelli ATS04/05',
    rOem: 3.0,
    bOem: 4040,
    oemCodes: Object.freeze([
      'Marelli ATS05 (08-03ATS05)',
      'Marelli ATS04 (215810020901)',
      'Ducati 55240121A',
      'Aprilia/Guzzi GU30729330',
    ]),
  }),
  Object.freeze({
    id: 'bosch_039',
    group: 'european',
    label: 'Bosch 0 280 130 039 (NTC M12-L Motorsport) — 2.04 kΩ / B=3450K',
    shortName: 'Bosch 039',
    rOem: 2.04,
    bOem: 3450,
    oemCodes: Object.freeze([
      'Bosch 0 280 130 039',
      'VW/Audi 046905379',
      'BMW 13621711371',
      'Porsche 92860614300',
      'Fiat 46433052',
      'Opel 90541577',
      'Honda 37880-P5T-G00',
    ]),
  }),
  Object.freeze({
    id: 'bosch_085',
    group: 'european',
    label: 'Bosch 0 280 130 085 (Open-Element Airbox) — 1.98 kΩ / B=3370K',
    shortName: 'Bosch 085',
    rOem: 1.98,
    bOem: 3370,
    oemCodes: Object.freeze([
      'Bosch 0 280 130 085',
      'VW/Audi 058905379',
      'Porsche 99360611400',
      'Fiat 7076354',
      'Delphi TS10491',
      'Hella 009109181',
    ]),
  }),

  // Japanese / Triumph / Denso / Keihin
  Object.freeze({
    id: 'jp_denso',
    group: 'japanese',
    label: 'Honda / Yamaha / Kawasaki (Denso/Keihin) — 2.5 kΩ / B=3950K',
    shortName: 'Honda / Yamaha / Kawasaki',
    rOem: 2.5,
    bOem: 3950,
    oemCodes: Object.freeze([
      'Honda 37880-KWW-C01',
      'Honda 37880-MBG-013',
      'Honda 37880-P05-A00',
      'Yamaha 5YU-85886-00',
      'Yamaha 8FP-85886-00',
      'Kawasaki 21176-0048',
    ]),
  }),
  Object.freeze({
    id: 'suzuki_triumph',
    group: 'japanese',
    label: 'Suzuki / Triumph — 3.3 kΩ / B=3950K',
    shortName: 'Suzuki / Triumph',
    rOem: 3.3,
    bOem: 3950,
    oemCodes: Object.freeze([
      'Suzuki 13650-41F10',
      'Triumph T1290088',
      'Triumph T1292004',
      'Triumph T1290627',
      'Triumph T2200628',
    ]),
  }),
  Object.freeze({
    id: 'denso_keihin_2k',
    group: 'japanese',
    label: 'Denso / Keihin Standard 2.0 kΩ — 2.0 kΩ / B=3950K',
    shortName: 'Denso / Keihin 2k',
    rOem: 2.0,
    bOem: 3950,
    oemCodes: Object.freeze([
      'Aprilia AP8124936',
      'Keihin EFI 2.0–2.4 kΩ NTC',
    ]),
  }),

  // Aftermarket / Industrial / Custom
  Object.freeze({
    id: 'gm_delphi',
    group: 'universal',
    label: 'GM / Delphi 25036751 (Standalone ECU / MegaSquirt) — 2.75 kΩ / B=3975K',
    shortName: 'GM / Delphi',
    rOem: 2.75,
    bOem: 3975,
    oemCodes: Object.freeze([
      'GM/Delphi 25036751',
      'GM 25037225',
      'GM 25037334',
      'ACDelco 213-190',
      'GM 12160244',
      'ACDelco 213-243',
    ]),
  }),
  Object.freeze({
    id: 'industrial_10k',
    group: 'universal',
    label: 'Industrial / Custom Sensors — 10.0 kΩ / B=3950K',
    shortName: 'Custom 10 kΩ',
    rOem: 10.0,
    bOem: 3950,
    oemCodes: Object.freeze([
      'MF52-103 (B3950)',
      'Vishay NTCLE100E3103',
    ]),
  }),
  Object.freeze({
    id: 'ntc_10k_3435',
    group: 'universal',
    label: 'Precision NTC 10 kΩ / B=3435K (Semitec 103AT / Vishay)',
    shortName: 'NTC 10k B3435',
    rOem: 10.0,
    bOem: 3435,
    oemCodes: Object.freeze([
      'Semitec 103AT-2',
      'Semitec 103AT-11',
      'MF52-103 (B3435)',
    ]),
  }),
  Object.freeze({
    id: 'custom',
    group: 'universal',
    label: 'Custom (Manual / Measured)',
    shortName: 'Custom',
    rOem: null,
    bOem: null,
    oemCodes: Object.freeze([]),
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
  e6: Object.freeze({
    id: 'e6',
    label: 'Standard E6 NTCs (Easiest to Source)',
    values: Object.freeze([
      1.0, 1.5, 2.2, 3.3, 4.7, 6.8, 10.0, 15.0, 22.0, 33.0, 47.0, 68.0,
      100.0, 150.0, 220.0,
    ]),
  }),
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

export const TOLERANCE_OPTIONS = Object.freeze([0, 1, 5]);

export const SAFETY_LIMITS = Object.freeze({
  highGainPct: 10.0,
  lowEcuTempC: -20.0,
});

export const WIZARD_MARKET_BETAS = Object.freeze([
  Object.freeze({ value: 3950, priority: 1, availability: 'easy' }),
  Object.freeze({ value: 3435, priority: 2, availability: 'common' }),
  Object.freeze({ value: 3977, priority: 2, availability: 'common' }),
  Object.freeze({ value: 4100, priority: 3, availability: 'specialty' }),
  Object.freeze({ value: 4250, priority: 3, availability: 'specialty' }),
]);

export const WIZARD_RULES = Object.freeze({
  singleErrThresholdPct: 2.0,
  maxPairRatio: 10.0,
  maxBalancedPairErrPct: 2.0,
  maxBalancedErrorIncreasePct: 2.0,
  easyBeta: 3950,
});

export const DEFAULT_STATE = Object.freeze({
  lang: 'en',
  presetId: '',
  rOem: null,
  bOem: null,
  gainPct: 7.2,
  seriesKey: 'commercial',
  selectedConfigId: 'replace_par_1',
  betaPreset: '4250',
  bTestCustom: 4250,
  chartMode: 'enrichment',
  tolerancePct: 0,
  customSimEnabled: false,
  customSimMode: 'replace_parallel',
  customSimR1: 18.0,
  customSimR2: 47.0,
});
