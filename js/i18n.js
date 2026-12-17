/**
 * Bilingual dictionary (English primary, Italian secondary) and formatting helpers.
 * Pure module with zero DOM dependencies.
 */

import { ENRICHMENT_LEVELS, OEM_PRESETS, SERIES_CATALOG } from './constants.js';
import { formatNominal, getLevelBand } from './physics.js';

export const SUPPORTED_LANGS = Object.freeze(['en', 'it']);
export const DEFAULT_LANG = 'en';

export const TRANSLATIONS = Object.freeze({
  en: Object.freeze({
    pageTitle: 'Super IAT Calculator & NTC Matcher',
    appTitle: 'Super IAT Calculator & NTC Matcher',
    appSubtitle: 'Universal Intake Air Temperature (IAT) NTC thermistor calculator & bench matcher.',
    brandLogoAlt: 'GMG Design logo',
    langSwitchAria: 'Language selector',
    shareSetup: 'Share setup',
    shareCopied: 'Link copied!',
    shareFailed: 'Copy failed',
    themeToLight: 'Light mode',
    themeToDark: 'Dark mode',
    themeToggleAria: 'Toggle light or dark color theme',
    validationTitle: 'Check input values:',

    sec1Title: '1. Original OEM IAT Sensor Parameters',
    presetLabel: 'Motorcycle / Manufacturer Preset',
    rOemLabel: 'Original Resistance at 25°C (OEM R25 in kΩ)',
    bOemLabel: 'Original Beta Constant (OEM B25/85 in Kelvin)',
    deriveLabel: 'Derive OEM R25 from Multimeter Reading (if unknown)',
    measRPlaceholder: 'kΩ reading',
    measTPlaceholder: 'Room temp °C',
    measRAria: 'Measured resistance in kilohms',
    measTAria: 'Ambient temperature in degrees Celsius',
    deriveBtn: 'Calc R25',
    deriveMissing: 'Enter both measured resistance (kΩ) and ambient temperature (°C).',
    deriveRangeError: 'Measurement out of range: check kΩ ({rMin}–{rMax}), temp ({tMin}–{tMax} °C), and Beta ({bMin}–{bMax} K).',
    deriveSuccess: 'Derived OEM R25 at 25°C: {r25} kΩ (preset switched to Custom).',

    sec2Title: '2. Performance Target (Fuel Enrichment)',
    gainLabelPrefix: 'Target Fuel Enrichment:',
    gainRangeAria: 'Target fuel enrichment percentage',
    kpiRTargetLbl: 'Total Target R25 (Replacement)',
    kpiBTargetLbl: 'Ideal Beta (Flat Curve)',
    kpiDtLbl: 'Thermal Shift at 25°C (ΔT)',
    kpiAfrLbl: 'Estimated Transient AFR',
    seriesNotePrefix: '*If you prefer an ',
    seriesNoteStrong: 'External SERIES Module',
    seriesNoteMid: ' (keeping the OEM IAT sensor), the added NTC network must equal ',
    seriesNoteSuffix: ' at 25°C.',

    sec3Title: '3. Best Commercial NTC Combinations',
    seriesSelectLabel: 'Resistor series:',
    sec3Hint: 'Select a row to update the thermal curve chart and multimeter bench test table.',
    thSelect: 'Use',
    thConfig: 'Recommended Configuration',
    thComponents: 'Components to Buy (at 25°C)',
    thEqR25: 'Equivalent R25',
    thError: 'Target Error',
    thActualGain: 'Actual Fuel Gain',
    selectConfigAria: 'Select configuration {title}',

    sec4Title: '4. Thermal Behavior Curve (0°C – 40°C)',
    chartModeEnrich: 'Fuel Enrichment (%)',
    chartModeResist: 'Resistance (kΩ)',
    chartModeAria: 'Chart display mode',
    driftSummary: 'Thermal stability 0–40°C: {min}% to {max}% (spread {drift}%)',
    chartTitleEnrich: 'Fuel Enrichment Curve vs Target (0°C to 40°C)',
    chartTitleResist: 'Modified vs OEM Resistance Curve (0°C to 40°C)',
    chartLegendActual: 'Simulated Gain (%)',
    chartLegendTarget: 'Target ({target}%)',
    chartLegendModR: 'Modified Total (kΩ)',
    chartLegendOemR: 'OEM IAT (kΩ)',
    chartAxisTemp: 'Ambient Air Temp (°C)',
    chartAxisEnrich: 'Fuel Enrichment (%)',
    chartAxisResist: 'Resistance (kΩ)',
    chartTooltipEnrich: '{temp}°C | Gain: {gain} | ECU: {ecu}°C | Total: {rtot} kΩ',
    chartTooltipResist: '{temp}°C | Modified: {rtot} kΩ | OEM: {roem} kΩ',

    sec5Title: '5. Master Multimeter Bench Test Table (0°C – 40°C)',
    activeConfigPrefix: 'Active setup:',
    betaLabel: 'Actual Beta of purchased NTCs:',
    betaCustomLabel: 'Custom Beta (K):',
    exportCsvBtn: 'Export CSV',
    printBtn: 'Print Sheet',
    thTempReal: 'Real Temp (°C)',
    thOemIat: 'OEM IAT (kΩ)',
    thNtc1Single: 'NTC ({r1} kΩ)',
    thNtc1Num: 'NTC 1 ({r1} kΩ)',
    thNtc2Num: 'NTC 2 ({r2} kΩ)',
    thModParallel: 'Parallel ({r1} // {r2})',
    thModSeries: 'Series ({r1} + {r2})',
    thModTotal: 'Total ECU R (kΩ)',
    thEcuTemp: 'ECU Temp (°C)',
    thFuelGain: 'Fuel Gain (%)',

    csvFilename: 'super-iat-bench-test.csv',
    csvMetaSetup: 'Configuration',
    csvMetaOem: 'OEM Sensor',
    csvMetaTarget: 'Target Gain (%)',
    csvMetaBetaTest: 'Test NTC Beta (K)',
    csvColAddon: 'Added Network (kΩ)',

    footerBrand: 'Engineered by GMG Design',
    footerRepo: 'GitHub Repository',
    footerDisclaimer: 'Technical calculation reference for bench testing and motorsport tuning. Always monitor AFR and combustion safety when altering intake air temperature signals.',

    errROem: 'OEM R25 must be between {min} and {max} kΩ.',
    errBOem: 'OEM Beta must be between {min} and {max} K.',
    errGainPct: 'Fuel enrichment must be between {min}% and {max}%.',
    errBTest: 'Test NTC Beta must be between {min} and {max} K.',
    errGeneric: 'Invalid numeric input value.',
    levelCustomBand: '{name} Level',
  }),

  it: Object.freeze({
    pageTitle: 'Super IAT Calculator & NTC Matcher',
    appTitle: 'Super IAT Calculator & NTC Matcher',
    appSubtitle: 'Calcolatore universale per la modifica del sensore temperatura aria aspirata (IAT) tramite termistori NTC.',
    brandLogoAlt: 'Logo GMG Design',
    langSwitchAria: 'Selettore lingua',
    shareSetup: 'Condividi setup',
    shareCopied: 'Link copiato!',
    shareFailed: 'Copia non riuscita',
    themeToLight: 'Tema chiaro',
    themeToDark: 'Tema scuro',
    themeToggleAria: 'Cambia tema chiaro o scuro',
    validationTitle: 'Controlla i parametri inseriti:',

    sec1Title: '1. Parametri Sensore IAT Originale (OEM)',
    presetLabel: 'Preset Moto / Costruttore',
    rOemLabel: 'Resistenza Originale a 25°C (R25 OEM in kΩ)',
    bOemLabel: 'Costante Beta Originale (B25/85 OEM in Kelvin)',
    deriveLabel: 'Calcola R25 Originale da misura col multimetro (se sconosciuta)',
    measRPlaceholder: 'kΩ letti col tester',
    measTPlaceholder: 'Temp °C stanza',
    measRAria: 'Resistenza misurata in kilohm',
    measTAria: 'Temperatura ambiente in gradi Celsius',
    deriveBtn: 'Calcola R25',
    deriveMissing: 'Inserisci sia i kΩ letti col tester sia la temperatura ambiente (°C).',
    deriveRangeError: 'Misura fuori intervallo: verifica kΩ ({rMin}–{rMax}), temp ({tMin}–{tMax} °C) e Beta ({bMin}–{bMax} K).',
    deriveSuccess: 'R25 originale calcolata a 25°C: {r25} kΩ (preset impostato su Personalizzato).',

    sec2Title: '2. Obiettivo Prestazionale (Enrichment Target)',
    gainLabelPrefix: 'Incremento Carburante Desiderato:',
    gainRangeAria: 'Percentuale di incremento carburante desiderata',
    kpiRTargetLbl: 'R25 Totale Target (Sostituzione)',
    kpiBTargetLbl: 'Beta Ideale (Curva Piatta)',
    kpiDtLbl: 'Shift Termico a 25°C (ΔT)',
    kpiAfrLbl: 'AFR Stimato nei Transitori',
    seriesNotePrefix: '*Se preferisci il ',
    seriesNoteStrong: 'Modulo Esterno in SERIE',
    seriesNoteMid: ' (mantenendo la IAT originale), la rete NTC aggiuntiva deve valere ',
    seriesNoteSuffix: ' a 25°C.',

    sec3Title: '3. Migliori Combinazioni NTC Commerciali',
    seriesSelectLabel: 'Serie resistenze:',
    sec3Hint: 'Seleziona una riga per aggiornare la curva termica e la tabella di collaudo col multimetro.',
    thSelect: 'Usa',
    thConfig: 'Configurazione Consigliata',
    thComponents: 'Componenti da Acquistare (a 25°C)',
    thEqR25: 'R25 Equivalente',
    thError: 'Errore vs Target',
    thActualGain: 'Incremento Reale',
    selectConfigAria: 'Seleziona configurazione {title}',

    sec4Title: '4. Curva Termica di Comportamento (0°C – 40°C)',
    chartModeEnrich: 'Arricchimento (%)',
    chartModeResist: 'Resistenza (kΩ)',
    chartModeAria: 'Modalità grafico',
    driftSummary: 'Stabilità termica 0–40°C: da {min}% a {max}% (escursione {drift}%)',
    chartTitleEnrich: 'Curva Arricchimento Reale vs Target (0°C – 40°C)',
    chartTitleResist: 'Curva Resistenza Modificata vs OEM (0°C – 40°C)',
    chartLegendActual: 'Arricchimento Reale (%)',
    chartLegendTarget: 'Target ({target}%)',
    chartLegendModR: 'Totale Modificata (kΩ)',
    chartLegendOemR: 'IAT Originale (kΩ)',
    chartAxisTemp: 'Temperatura Aria Reale (°C)',
    chartAxisEnrich: 'Arricchimento (%)',
    chartAxisResist: 'Resistenza (kΩ)',
    chartTooltipEnrich: '{temp}°C | Benzina: {gain} | ECU: {ecu}°C | Totale: {rtot} kΩ',
    chartTooltipResist: '{temp}°C | Modificata: {rtot} kΩ | OEM: {roem} kΩ',

    sec5Title: '5. Tabella Master di Collaudo col Multimetro (da 0°C a 40°C)',
    activeConfigPrefix: 'Configurazione attiva:',
    betaLabel: 'Beta reale delle NTC acquistate:',
    betaCustomLabel: 'Beta Personalizzato (K):',
    exportCsvBtn: 'Esporta CSV',
    printBtn: 'Stampa Scheda',
    thTempReal: 'Temp. Reale (°C)',
    thOemIat: 'IAT Originale (kΩ)',
    thNtc1Single: 'NTC ({r1} kΩ)',
    thNtc1Num: 'NTC 1 ({r1} kΩ)',
    thNtc2Num: 'NTC 2 ({r2} kΩ)',
    thModParallel: 'Parallelo ({r1} // {r2})',
    thModSeries: 'Serie ({r1} + {r2})',
    thModTotal: 'Totale ECU (kΩ)',
    thEcuTemp: 'Temp. Letta ECU (°C)',
    thFuelGain: 'Benzina (%)',

    csvFilename: 'super-iat-collaudo.csv',
    csvMetaSetup: 'Configurazione',
    csvMetaOem: 'Sensore OEM',
    csvMetaTarget: 'Target Incremento (%)',
    csvMetaBetaTest: 'Beta NTC Collaudo (K)',
    csvColAddon: 'Rete Aggiunta (kΩ)',

    footerBrand: 'Progettato da GMG Design',
    footerRepo: 'Repository GitHub',
    footerDisclaimer: 'Strumento di calcolo tecnico per banco prova e uso agonistico/pista. Verificare sempre rapporto stechiometrico (AFR) e margini di sicurezza motore.',

    errROem: 'R25 OEM deve essere compreso tra {min} e {max} kΩ.',
    errBOem: 'Beta OEM deve essere compreso tra {min} e {max} K.',
    errGainPct: 'Incremento carburante deve essere compreso tra {min}% e {max}%.',
    errBTest: 'Beta NTC collaudo deve essere compreso tra {min} e {max} K.',
    errGeneric: 'Valore numerico non valido.',
    levelCustomBand: 'Livello {name}',
  }),
});

const PRESET_LABELS = Object.freeze({
  en: Object.freeze({
    bmw: 'BMW Motorrad (F800GS, R1200, K1200/1300) — 5.0 kΩ / B=3960K',
    italian_ktm: 'Ducati / KTM / Moto Guzzi / Aprilia (Marelli/Bosch) — 2.2 kΩ / B=3900K',
    jp_denso: 'Honda / Yamaha / Kawasaki (Denso/Keihin) — 2.5 kΩ / B=3950K',
    suzuki_triumph: 'Suzuki / Triumph — 3.3 kΩ / B=3950K',
    industrial_10k: 'Industrial / Custom Sensors — 10.0 kΩ / B=3950K',
    custom: 'Custom (Manual / Measured)',
  }),
  it: Object.freeze({
    bmw: 'BMW Motorrad (F800GS, R1200, K1200/1300) — 5.0 kΩ / B=3960K',
    italian_ktm: 'Ducati / KTM / Moto Guzzi / Aprilia (Marelli/Bosch) — 2.2 kΩ / B=3900K',
    jp_denso: 'Honda / Yamaha / Kawasaki (Denso/Keihin) — 2.5 kΩ / B=3950K',
    suzuki_triumph: 'Suzuki / Triumph — 3.3 kΩ / B=3950K',
    industrial_10k: 'Sensori Industriali / Custom — 10.0 kΩ / B=3950K',
    custom: 'Personalizzato (Manuale / Misurato)',
  }),
});

const LEVEL_TEXT = Object.freeze({
  en: Object.freeze({
    base: Object.freeze({ name: 'Base', desc: '100% Stock Bike' }),
    medium: Object.freeze({ name: 'Medium', desc: 'Homologated Exhaust' }),
    balanced: Object.freeze({ name: 'Balanced', desc: 'Standard / Full Range' }),
    power: Object.freeze({ name: 'Power', desc: 'Exhaust + Race Filter' }),
  }),
  it: Object.freeze({
    base: Object.freeze({ name: 'Base', desc: 'Moto 100% Stock' }),
    medium: Object.freeze({ name: 'Medio', desc: 'Scarico Omologato' }),
    balanced: Object.freeze({ name: 'Bilanciato', desc: 'Standard / Pieno' }),
    power: Object.freeze({ name: 'Power', desc: 'Scarico + Filtro Race' }),
  }),
});

const SERIES_LABELS = Object.freeze({
  en: Object.freeze({
    commercial: 'Commercial NTCs (Full E12 + 2k/5k/20k/50k/200k)',
    e12: 'Full E12 Series + 5 kΩ',
    e24: 'Extended E24 Series (+ 5k / 50k)',
  }),
  it: Object.freeze({
    commercial: 'NTC Commerciali (E12 + 2k/5k/20k/50k/200k)',
    e12: 'Serie E12 Completa + 5 kΩ',
    e24: 'Serie Estesa E24 (+ 5k / 50k)',
  }),
});

const BETA_LABELS = Object.freeze({
  en: Object.freeze({
    4250: 'B = 4250 K (Ideal Spec)',
    4100: 'B = 4100 K (Industrial TDK / EPCOS)',
    3977: 'B = 3977 K (Vishay NTCLE100E3)',
    3950: 'B = 3950 K (Commercial Standard)',
    3900: 'B = 3900 K (Bosch / Marelli)',
    custom: 'Custom...',
  }),
  it: Object.freeze({
    4250: 'B = 4250 K (Specifica Ideale)',
    4100: 'B = 4100 K (Industriale TDK / EPCOS)',
    3977: 'B = 3977 K (Vishay NTCLE100E3)',
    3950: 'B = 3950 K (Standard Commerciale)',
    3900: 'B = 3900 K (Bosch / Marelli)',
    custom: 'Personalizzato...',
  }),
});

const CONFIG_TITLES = Object.freeze({
  en: Object.freeze({
    replace_par_1: '1. Internal Replacement (2 NTCs in Parallel — Top Precision)',
    replace_par_2: '2. Internal Replacement (Alternative 2 NTCs in Parallel)',
    replace_ser_1: '3. Internal Replacement (2 NTCs in Series)',
    replace_single: '4. Internal Replacement (Single NTC)',
    ext_ser_par: '5. External Module in SERIES with OEM IAT (2 NTCs Parallel)',
    ext_ser_single: '6. External Module in SERIES with OEM IAT (Single NTC)',
  }),
  it: Object.freeze({
    replace_par_1: '1. Sostituzione Interna (2 NTC in Parallelo — Top Precisione)',
    replace_par_2: '2. Sostituzione Interna (Alternativa 2 NTC in Parallelo)',
    replace_ser_1: '3. Sostituzione Interna (2 NTC in Serie)',
    replace_single: '4. Sostituzione Interna (1 Sola NTC Singola)',
    ext_ser_par: '5. Modulo Esterno in SERIE alla IAT (2 NTC in Parallelo)',
    ext_ser_single: '6. Modulo Esterno in SERIE alla IAT (1 NTC Singola)',
  }),
});

const CONFIG_SHORT_TITLES = Object.freeze({
  en: Object.freeze({
    replace_par_1: 'Parallel Top',
    replace_par_2: 'Parallel Alt.',
    replace_ser_1: 'Internal Series',
    replace_single: 'Single NTC',
    ext_ser_par: 'Ext. Series (2 NTC)',
    ext_ser_single: 'Ext. Series (1 NTC)',
  }),
  it: Object.freeze({
    replace_par_1: 'Parallelo Top',
    replace_par_2: 'Parallelo Alt.',
    replace_ser_1: 'Serie Interna',
    replace_single: 'NTC Singola',
    ext_ser_par: 'Serie Est. (2 NTC)',
    ext_ser_single: 'Serie Est. (1 NTC)',
  }),
});

/**
 * Normalizes a language string to a supported locale ('en' or 'it').
 * @param {string|null|undefined} lang
 * @returns {'en'|'it'}
 */
export function normalizeLang(lang) {
  if (typeof lang === 'string') {
    const clean = lang.trim().toLowerCase().slice(0, 2);
    if (SUPPORTED_LANGS.includes(clean)) {
      return clean;
    }
  }
  return DEFAULT_LANG;
}

/**
 * Looks up a localized UI string and interpolates {placeholders}.
 * @param {string} lang
 * @param {string} key
 * @param {Record<string, string|number>} [params]
 * @returns {string}
 */
export function t(lang, key, params = {}) {
  const locale = normalizeLang(lang);
  const dict = TRANSLATIONS[locale] ?? TRANSLATIONS.en;
  const fallback = TRANSLATIONS.en[key] ?? key;
  let text = dict[key] ?? fallback;

  for (const [paramKey, val] of Object.entries(params)) {
    text = text.replaceAll(`{${paramKey}}`, String(val));
  }
  return text;
}

/**
 * Returns the localized OEM preset label.
 * @param {string} lang
 * @param {string} presetId
 * @returns {string}
 */
export function getPresetLabel(lang, presetId) {
  const locale = normalizeLang(lang);
  const fallback = OEM_PRESETS.find((item) => item.id === presetId)?.label ?? presetId;
  return PRESET_LABELS[locale]?.[presetId] ?? fallback;
}

/**
 * Returns localized name and description for one of the 4 preset enrichment levels.
 * @param {string} lang
 * @param {string} levelId
 * @returns {{ name: string, desc: string }}
 */
export function getLevelText(lang, levelId) {
  const locale = normalizeLang(lang);
  const fallback = ENRICHMENT_LEVELS.find((item) => item.id === levelId) ?? { name: levelId, desc: '' };
  return LEVEL_TEXT[locale]?.[levelId] ?? { name: fallback.name, desc: fallback.desc };
}

/**
 * Returns localized summary label for the enrichment slider value.
 * @param {string} lang
 * @param {number} gainPct
 * @returns {string}
 */
export function getLevelSummary(lang, gainPct) {
  const band = getLevelBand(gainPct);
  const text = getLevelText(lang, band.id);
  if (band.exact) {
    return `${text.name} — ${text.desc}`;
  }
  return t(lang, 'levelCustomBand', { name: text.name });
}

/**
 * Returns localized resistor series dropdown label.
 * @param {string} lang
 * @param {string} seriesKey
 * @returns {string}
 */
export function getSeriesLabel(lang, seriesKey) {
  const locale = normalizeLang(lang);
  const fallback = SERIES_CATALOG[seriesKey]?.label ?? seriesKey;
  return SERIES_LABELS[locale]?.[seriesKey] ?? fallback;
}

/**
 * Returns localized Beta preset option label, embedding calculated B_ideal when betaId === 'ideal'.
 * @param {string} lang
 * @param {string} betaId
 * @param {number|null} [bIdeal=null]
 * @returns {string}
 */
export function getBetaPresetLabel(lang, betaId, bIdeal = null) {
  const locale = normalizeLang(lang);
  if (betaId === 'ideal') {
    const valText = Number.isFinite(bIdeal) ? ` (${bIdeal} K)` : '';
    return locale === 'it'
      ? `Beta Ideale calcolato${valText} — Curva Piatta`
      : `Calculated Ideal Beta${valText} — Flat Curve`;
  }
  return BETA_LABELS[locale]?.[betaId] ?? betaId;
}

/**
 * Returns localized full configuration row title.
 * @param {string} lang
 * @param {string} configId
 * @returns {string}
 */
export function getConfigTitle(lang, configId) {
  const locale = normalizeLang(lang);
  return CONFIG_TITLES[locale]?.[configId] ?? CONFIG_TITLES.en[configId] ?? configId;
}

/**
 * Returns localized short configuration badge title.
 * @param {string} lang
 * @param {string} configId
 * @returns {string}
 */
export function getConfigShortTitle(lang, configId) {
  const locale = normalizeLang(lang);
  return CONFIG_SHORT_TITLES[locale]?.[configId] ?? CONFIG_SHORT_TITLES.en[configId] ?? configId;
}

/**
 * Returns localized component purchase string for a solver configuration.
 * @param {string} lang
 * @param {{ mode: string, r1: number, r2: number|null, addonR25: number, componentLabel?: string }} config
 * @returns {string}
 */
export function getConfigComponentLabel(lang, config) {
  const locale = normalizeLang(lang);
  const r1 = formatNominal(config.r1);
  const r2 = config.r2 !== null && config.r2 !== undefined ? formatNominal(config.r2) : '';
  const oemPrefix = locale === 'it' ? 'IAT Orig.' : 'OEM IAT';

  switch (config.mode) {
    case 'replace_parallel':
      return `${r1} kΩ // ${r2} kΩ`;
    case 'replace_series':
      return `${r1} kΩ + ${r2} kΩ`;
    case 'replace_single':
      return `1x ${r1} kΩ`;
    case 'external_series_parallel':
      return `${oemPrefix} + (${r1} kΩ // ${r2} kΩ = ${config.addonR25.toFixed(2)} kΩ)`;
    case 'external_series_single':
      return `${oemPrefix} + 1x ${r1} kΩ`;
    default:
      return config.componentLabel ?? '';
  }
}

/**
 * Formats a structured validation error from physics.js into the active language.
 * @param {string} lang
 * @param {{ field: string, min: number, max: number, message?: string }} err
 * @returns {string}
 */
export function formatValidationError(lang, err) {
  const keyMap = {
    rOem: 'errROem',
    bOem: 'errBOem',
    gainPct: 'errGainPct',
    bTest: 'errBTest',
  };
  const key = keyMap[err.field];
  if (!key) {
    return err.message ?? t(lang, 'errGeneric');
  }
  return t(lang, key, { min: err.min, max: err.max });
}
