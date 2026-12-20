/**
 * Bilingual dictionary (English primary, Italian secondary) and formatting helpers.
 * Pure module with zero DOM dependencies.
 */

import { ENRICHMENT_LEVELS, OEM_PRESET_GROUPS, OEM_PRESETS, SERIES_CATALOG } from './constants.js';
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
    shareUrlUpdated: 'URL updated in address bar',
    shareFailed: 'Copy failed',
    resetBtn: 'Reset',
    resetAria: 'Reset all parameters to defaults',
    themeToLight: 'Light mode',
    themeToDark: 'Dark mode',
    themeToggleAria: 'Toggle light or dark color theme',
    validationTitle: 'Check input values:',

    sec1Title: '1. Original OEM IAT Sensor Parameters',
    presetLabel: 'Motorcycle / Manufacturer Preset',
    rOemLabel: 'Original Resistance at 25°C (OEM R25 in kΩ)',
    bOemLabel: 'Original Beta Constant (OEM B25/85 in Kelvin)',
    presetPlaceholder: '— Select your motorcycle / IAT sensor —',
    selectSensorPrompt: 'Select your motorcycle / OEM IAT sensor preset above (or choose Custom to calibrate with a multimeter) to view target values and NTC combinations.',
    rOemPlaceholder: 'e.g. 5.0',
    bOemPlaceholder: 'e.g. 3960',
    deriveLabel: '2-Point Calibration (Ambient + 0°C Ice Bath)',
    deriveRow1Label: 'Reading 1 — Ambient temperature',
    deriveRow2Label: 'Reading 2 — Ice-water bath (0°C)',
    measRPlaceholder: 'kΩ at ambient temp',
    measTPlaceholder: 'Ambient temp °C',
    measRAria: 'Measured resistance at ambient temperature in kilohms',
    measTAria: 'Ambient temperature in degrees Celsius',
    deriveBtn: 'Calc R25 & Beta',
    deriveMissing: 'Enter both measured resistance (kΩ) and ambient temperature (°C).',
    deriveRangeError: 'Measurement out of range: check kΩ ({rMin}–{rMax}), temp ({tMin}–{tMax} °C), and Beta ({bMin}–{bMax} K).',
    deriveSuccess: 'Derived OEM R25 at 25°C: {r25} kΩ (preset: {preset}).',
    measR2Placeholder: 'kΩ at 0°C',
    measT2Placeholder: '0 °C',
    measR2Aria: 'Measured resistance at 0 degrees Celsius in kilohms',
    measT2Aria: 'Fixed ice-water reference temperature at 0 degrees Celsius',
    derive2ptBtn: 'Calc R25 & Beta',
    derive2ptMissing: 'Enter the resistance at ambient temp (kΩ), ambient temp (°C), and resistance at 0°C (kΩ).',
    derive2ptSuccess: 'Derived OEM R25 = {r25} kΩ and Beta = {beta} K (preset: {preset}).',
    derive2ptError: 'Invalid reading: keep ambient temp well above 0°C (≥ 1°C) and make sure resistance at 0°C is higher than at ambient temp (Beta {bMin}–{bMax} K).',
    deriveDisabledHint: 'Select the Custom preset to calibrate with a multimeter (ambient + 0°C).',
    infoAriaIceBath: 'How to achieve an accurate 0°C ice-water reference',
    infoTipIceBath: 'Fill a glass with crushed ice (or small ice cubes) and add just enough cold water to cover the ice without making it float (about 70–80% ice, 20–30% water). Stir gently and wait 2–3 minutes so the slurry stabilizes at 0.0°C. Seal the sensor tip inside a thin plastic bag to keep the electrical pins dry, immerse it in the middle of the glass, and wait 30–60 seconds until the multimeter reading stops drifting before writing down the kΩ value.',
    warnHighEnrichment: 'High fuel enrichment (+{gain}%): may cause rich running, fouling, or ECU fuel-trim limits.',
    warnLowEcuTemp: 'Cold-limit warning: at {temp}°C ambient the ECU reads {ecu}°C — risk of cold-start flooding or IAT DTC/MIL fault.',

    sec2Title: '2. Performance Target (Fuel Enrichment)',
    gainLabelPrefix: 'Target Fuel Enrichment:',
    gainRangeAria: 'Target fuel enrichment percentage',
    gainDecAria: 'Decrease fuel enrichment by 0.1%',
    gainIncAria: 'Increase fuel enrichment by 0.1%',
    gainNumAria: 'Exact fuel enrichment percentage',
    kpiRTargetLbl: 'Total Target R25 (Replacement)',
    kpiBTargetLbl: 'Ideal Beta (Flat Curve)',
    kpiDtLbl: 'Thermal Shift at 25°C (ΔT)',
    kpiAfrLbl: 'Estimated Transient AFR',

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
    customSimToggle: 'Simulate owned NTC parts',
    customSimModeLabel: 'Topology:',
    customSimR1Label: 'R1 (kΩ):',
    customSimR2Label: 'R2 (kΩ):',
    customSimInvalid: 'Enter valid positive kΩ value(s) for custom NTC simulation.',
    simModeReplacePar: 'Internal — 2 NTC Parallel',
    simModeReplaceSer: 'Internal — 2 NTC Series',
    simModeReplaceSingle: 'Internal — Single NTC',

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
    chartLegendTol: '±{tol}% Tolerance Band',
    chartAxisTemp: 'Ambient Air Temp (°C)',
    chartAxisEnrich: 'Fuel Enrichment (%)',
    chartAxisResist: 'Resistance (kΩ)',
    chartTooltipEnrich: '{temp}°C | Gain: {gain} | ECU: {ecu}°C | Total: {rtot} kΩ',
    chartTooltipResist: '{temp}°C | Modified: {rtot} kΩ | OEM: {roem} kΩ',
    chartTipGain: 'Fuel Gain',
    chartTipTarget: 'Target',
    chartTipEcu: 'ECU Temp',
    chartTipModR: 'Modified R',
    chartTipOemR: 'OEM IAT',

    simBarTitle: 'Active Simulation Parameters',
    sec5Title: '5. Master Multimeter Bench Test Table (0°C – 40°C)',
    activeConfigPrefix: 'Active setup:',
    betaLabel: 'Actual Beta of purchased NTCs:',
    betaCustomLabel: 'Custom Beta (K):',
    tolLabel: 'Tolerance:',
    tolOff: 'Off',
    thTolRange: 'Range ±{tol}% (kΩ)',
    printOemLabel: 'OEM Sensor:',
    printTargetLabel: 'Target:',
    printSetupLabel: 'Active Setup:',
    printBetaLabel: 'Test Beta:',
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
    footerLicense: 'License: AGPLv3',
    footerPrivacyLink: 'Cookie & Privacy',
    footerCookieNote: 'No tracking or profiling cookies: uses only strictly necessary technical local storage (language & theme) and cookieless aggregate stats via GoatCounter.',
    privacyModalTitle: 'Cookie & Privacy Notice (EU / GDPR)',
    privacyCloseBtn: 'Close',
    privacyNoCookiesTitle: '1. No Tracking or Profiling Cookies',
    privacyNoCookiesBody: 'This website does not set any advertising, profiling, social media, or third-party tracking cookies, and does not load external fonts or advertising scripts. No personal data is sold, profiled, or used for marketing by the site owner.',
    privacyLocalStorageTitle: '2. Strictly Necessary Local Storage',
    privacyLocalStorageBody: 'To remember your explicit interface preferences directly in your browser, this app uses only technical local storage keys: "super-iat-lang" (language EN/IT) and "super-iat-theme" (dark/light theme). This data stays exclusively on your device, is never transmitted to any server, and can be cleared anytime from your browser settings. Under Article 5(3) of the EU ePrivacy Directive, strictly technical storage required for user-requested preferences does not require a tracking consent banner.',
    privacyAnalyticsTitle: '3. Cookieless Visit Statistics (GoatCounter)',
    privacyAnalyticsBody: 'To measure anonymous, aggregate visit counts, this site loads GoatCounter (mgabriele.goatcounter.com, script from gc.zgo.at). GoatCounter does not use cookies or localStorage, does not track users across websites, and does not store IP addresses or personally identifiable information. It collects only basic aggregate metrics such as page URL, referrer, approximate country, browser/OS family, and screen category (legal basis: legitimate interest under Art. 6(1)(f) GDPR; no cookie consent banner required under EU ePrivacy Art. 5(3)).',
    privacyHostingTitle: '4. Hosting (GitHub Pages)',
    privacyHostingBody: 'When hosted on GitHub Pages, GitHub (GitHub, Inc.) may automatically collect standard technical server logs (such as IP address and request timestamp) strictly for security, abuse prevention, and service reliability, in accordance with the GitHub Privacy Statement. All calculator inputs and results are processed exclusively client-side in your browser.',
    privacyRightsTitle: '5. Your Rights & Contact',
    privacyRightsBody: 'Because this tool does not store personal data on any server controlled by the author, there are no personal user accounts or server-side records to request, modify, or erase. Standard browser privacy controls or content blockers can also disable visit counting at any time. If you have questions, please open an issue on the GitHub repository linked in the footer.',
    footerDisclaimer: 'Legal Notice & Disclaimer: This tool is provided for informational, educational, and bench-testing purposes only, "as is", without any warranty of accuracy, completeness, or fitness for a particular purpose. To the fullest extent permitted by applicable law, the author and contributors assume no liability or responsibility for any vehicle modification, engine damage, personal injury, warranty voidance, or direct or indirect loss arising from the use of these calculations. Altering a motor vehicle’s intake air temperature (IAT) sensor signal or engine management system may affect emissions, safety, and type approval/homologation, and may render the vehicle non-compliant or unlawful for use on public roads. Always verify air-fuel ratio (AFR) and engine safety parameters, and consult and comply with all applicable local, national, and regional laws and vehicle inspection regulations before operating a modified vehicle.',
    legalNoticeTitle: 'Important Legal Notice & Liability Disclaimer',
    legalNoticeBody: 'Calculations are provided strictly for informational, educational, and closed-course/bench-testing purposes, with no warranty of any kind. The author accepts no liability for modifications performed on vehicles or for any resulting damage, malfunction, injury, or loss. Modifying motor vehicles (including IAT/ECU signals) may affect emissions and homologation and may make the vehicle unsuitable or illegal for public road use. Always consult and comply with applicable local and national laws before use.',

    errROem: 'OEM R25 must be between {min} and {max} kΩ.',
    errBOem: 'OEM Beta must be between {min} and {max} K.',
    errGainPct: 'Fuel enrichment must be between {min}% and {max}%.',
    errBTest: 'Test NTC Beta must be between {min} and {max} K.',
    errGeneric: 'Invalid numeric input value.',
    levelCustomBand: '{name} Level',

    wizToggleToWizard: 'Wizard',
    wizToggleToAdvanced: 'Advanced',
    wizToggleAria: 'Switch between Guided Wizard and Advanced calculator',
    copyPartsBtn: 'Copy parts',
    copyPartsCopied: 'Parts copied!',
    copyPartsAria: 'Copy active NTC component list',
    stickyTableBtn: 'Table',
    stickyTableAria: 'Scroll to multimeter bench test table',
    catalogBadgePrefix: 'Catalog:',
    wizStepLabel: 'Step {step} of {total}',
    wizStep1Short: 'Sensor',
    wizStep2Short: 'Target',
    wizStep3Short: 'Result',
    wizNext: 'Next',
    wizBack: 'Back',
    wizRestart: 'Start Over',
    wizOpenAdvanced: 'Open in Advanced',
    wizCopyList: 'Copy Shopping List',
    wizCopiedList: 'Shopping list copied!',
    wizStep1Title: 'Which motorcycle / IAT sensor do you have?',
    wizStep1Sub: 'Pick your OEM sensor curve. If unsure, use the shortcut to measure it with a multimeter in Advanced mode.',
    wizUnknownTitle: "I don't know / Measure with multimeter",
    wizStep1SelectHint: 'Tap a motorcycle / sensor card above to continue.',
    wizOemBtnLabel: 'OEM',
    wizOemBtnAria: 'Show OEM part numbers for {name}',
    wizOemTipTitle: 'OEM / Reference Part Numbers',
    wizOemTipNote: 'Cross-check connector and resistance on your service manual before ordering.',
    wizUnknownDesc: 'Switch to Advanced mode with Custom preset and 2-point calibration (ambient + 0°C) unlocked.',
    wizStep2Title: 'How much fuel enrichment do you want?',
    wizStep2Sub: 'Select the preset that best matches your bike setup.',
    wizResultTitle: 'Your recommended NTC setup',
    wizResultSub: 'Simplest replacement using standard E6 values (1x single within ±2.0%, otherwise balanced 2x parallel), recommended Beta, and quick bench check.',
    wizBadgeSingle: '1x Single NTC (E6)',
    wizBadgeParallel: '2x Parallel NTCs (E6)',
    wizBuyLabel: 'Components to buy (at 25°C)',
    wizEqLabel: 'Equivalent R25',
    wizErrLabel: 'Error vs Target',
    wizGainLabel: 'Actual Gain (25°C)',
    wizAltHeading: 'Alternative option:',
    wizUseAltHint: 'Explore all 4 options and custom parts in Advanced mode.',
    wizBalancedNote: 'Balanced pair selected ({rec}) instead of unbalanced {raw} (error {recErr}% vs {rawErr}%) so values are easier to source and match.',
    wizFallbackNote: 'Safety fallback: an unbalanced pair ({rec}) was kept because the closest balanced pair exceeded the ±2.0% error limit (raw error {rawErr}%).',
    wizBetaTitle: 'Recommended NTC Beta (B25/85)',
    wizBetaIdealLbl: 'Ideal calculated Beta:',
    wizBetaRecBadge: 'Best Match',
    wizBetaEasyBadge: 'Easiest to Find',
    wizBetaAvailEasy: 'Standard — easy to find everywhere',
    wizBetaAvailCommon: 'Common — widely stocked',
    wizBetaAvailSpecialty: 'Specialty — check supplier stock',
    wizBetaRangeLbl: '0–40°C gain range:',
    wizBetaDriftLbl: 'Thermal drift:',
    wizBetaSameNote: 'B = {beta} K is both the closest commercial Beta and the easiest to find.',
    wizBenchTitle: 'Quick multimeter check (at recommended B = {beta} K)',
    wizBench20: 'At 20°C ambient',
    wizBench25: 'At 25°C ambient',
    wizBenchOem: 'OEM sensor:',
    wizBenchEcu: 'ECU reads:',
    wizCopyHeading: 'Super IAT Calculator — Shopping List',
    wizCopySensor: 'OEM Sensor',
    wizCopyTarget: 'Target Gain',
    wizCopyMode: 'Solution',
    wizCopyParts: 'Buy (at 25°C)',
    wizCopyBeta: 'Recommended Beta',
    wizCopyEasyBeta: 'Easy Alternative Beta',
    wizCopyBench: 'Bench Check (kΩ)',
    wizCopyErr: 'Target Error',

    infoAriaSec1: 'Info about Original OEM IAT Sensor parameters',
    infoTipSec1: 'Select your motorcycle preset to load nominal resistance at 25°C (R25) and Beta curve (B25/85). If your sensor is not listed, choose Custom to unlock 2-point multimeter calibration (one reading at ambient temp and one in a 0°C ice-water bath).',
    infoAriaSec2: 'Info about Performance Target enrichment',
    infoTipSec2: 'Set how much extra fuel the ECU should estimate by shifting perceived air temperature colder. Use Base for stock bikes, Medium for slip-on exhaust, Balanced (+7.2%) for standard tuning, or Power for exhaust + high-flow filter. Watch any amber warnings above +10%.',
    infoAriaSec3: 'Info about NTC combinations matcher',
    infoTipSec3: 'Compares commercial NTC thermistors for direct internal replacement across 4 topologies (parallel, alt. parallel, series, single). Switch catalog between E6 (easiest to buy) and Commercial/E12/E24 (tighter match). Green badges mean ≤2% error vs target.',
    infoAriaSimBar: 'Info about Active Simulation Parameters',
    infoTipSimBar: 'Choose the real Beta constant printed on the NTCs you plan to buy (3950 K is easiest to find; Ideal Beta keeps enrichment flat across 0–40°C). Tolerance (±1% or ±5%) shows the real-world spread on both the curve and the bench table.',
    infoAriaSec4: 'Info about Thermal Behavior Curve',
    infoTipSec4: 'Shows how enrichment (%) or resistance (kΩ) behaves from 0°C to 40°C against the dashed orange target line. Drag or tap anywhere on the chart to inspect exact ECU temperature and kΩ values at a specific ambient temperature.',
    infoAriaSec5: 'Info about Multimeter Bench Test Table',
    infoTipSec5: 'Use this table with a multimeter before installing the mod on the bike. Highlighted rows (20°C, 21°C, 25°C) match typical workshop temperatures. Export CSV (comma in EN, semicolon in IT) or print the compact A4 bench sheet.',
    infoAriaWiz1: 'Info about selecting your sensor',
    infoTipWiz1: 'Pick the motorcycle or OEM sensor family matching your bike. If you do not know it or modified the sensor, tap "I don’t know / Measure with multimeter" to open Advanced calibration.',
    infoAriaWiz2: 'Info about choosing enrichment target',
    infoTipWiz2: 'Pick the level matching your intake/exhaust setup. Balanced (+7.2%) is the best all-around starting point for most fuel-injected motorcycles.',
    infoAriaWiz3: 'Info about your recommended result',
    infoTipWiz3: 'The Wizard uses standard E6 NTC values (easiest to find). It picks 1 single NTC if error is within ±2.0%, otherwise a balanced 2-NTC parallel pair. Compare the best Beta against 3950 K and verify with your multimeter at 20°C or 25°C before riding.',
  }),

  it: Object.freeze({
    pageTitle: 'Super IAT Calculator & NTC Matcher',
    appTitle: 'Super IAT Calculator & NTC Matcher',
    appSubtitle: 'Calcolatore universale per la modifica del sensore temperatura aria aspirata (IAT) tramite termistori NTC.',
    brandLogoAlt: 'Logo GMG Design',
    langSwitchAria: 'Selettore lingua',
    shareSetup: 'Condividi setup',
    shareCopied: 'Link copiato!',
    shareUrlUpdated: 'Link pronto nella barra URL',
    shareFailed: 'Copia non riuscita',
    resetBtn: 'Reset',
    resetAria: 'Ripristina i parametri predefiniti',
    themeToLight: 'Tema chiaro',
    themeToDark: 'Tema scuro',
    themeToggleAria: 'Cambia tema chiaro o scuro',
    validationTitle: 'Controlla i parametri inseriti:',

    sec1Title: '1. Parametri Sensore IAT Originale (OEM)',
    presetLabel: 'Preset Moto / Costruttore',
    rOemLabel: 'Resistenza Originale a 25°C (R25 OEM in kΩ)',
    bOemLabel: 'Costante Beta Originale (B25/85 OEM in Kelvin)',
    presetPlaceholder: '— Seleziona moto / sensore IAT —',
    selectSensorPrompt: 'Seleziona il preset della tua moto / sensore IAT qui sopra (oppure scegli Personalizzato per calibrare col multimetro) per visualizzare i calcoli e le combinazioni NTC.',
    rOemPlaceholder: 'es. 5.0',
    bOemPlaceholder: 'es. 3960',
    deriveLabel: 'Calibrazione a 2 punti (Ambiente + Bagno a 0°C)',
    deriveRow1Label: 'Lettura 1 — Temperatura ambiente',
    deriveRow2Label: 'Lettura 2 — Acqua e ghiaccio (0°C)',
    measRPlaceholder: 'kΩ a temp. ambiente',
    measTPlaceholder: 'Temp. ambiente °C',
    measRAria: 'Resistenza misurata a temperatura ambiente in kilohm',
    measTAria: 'Temperatura ambiente in gradi Celsius',
    deriveBtn: 'Calcola R25 e Beta',
    deriveMissing: 'Inserisci sia i kΩ letti col tester sia la temperatura ambiente (°C).',
    deriveRangeError: 'Misura fuori intervallo: verifica kΩ ({rMin}–{rMax}), temp ({tMin}–{tMax} °C) e Beta ({bMin}–{bMax} K).',
    deriveSuccess: 'R25 originale calcolata a 25°C: {r25} kΩ (preset: {preset}).',
    measR2Placeholder: 'kΩ a 0°C',
    measT2Placeholder: '0 °C',
    measR2Aria: 'Resistenza misurata a 0 gradi Celsius in kilohm',
    measT2Aria: 'Temperatura di riferimento fissa a 0 gradi Celsius',
    derive2ptBtn: 'Calcola R25 e Beta',
    derive2ptMissing: 'Inserisci resistenza a temperatura ambiente (kΩ), temperatura ambiente (°C) e resistenza a 0°C (kΩ).',
    derive2ptSuccess: 'Calcolati R25 OEM = {r25} kΩ e Beta = {beta} K (preset: {preset}).',
    derive2ptError: 'Misure non valide: verifica che la temperatura ambiente sia ben sopra 0°C (≥ 1°C) e che la resistenza a 0°C sia maggiore di quella ambiente (Beta {bMin}–{bMax} K).',
    deriveDisabledHint: 'Seleziona il preset Personalizzato per calibrare col multimetro (ambiente + 0°C).',
    infoAriaIceBath: 'Come ottenere una temperatura di riferimento precisa a 0°C',
    infoTipIceBath: 'Riempi un bicchiere di ghiaccio triturato (o cubetti molto piccoli) e aggiungi acqua fredda appena sufficiente a coprirlo senza far galleggiare il ghiaccio (circa 70–80% ghiaccio, 20–30% acqua). Mescola delicatamente e attendi 2–3 minuti: la miscela acqua-ghiaccio si stabilizza naturalmente a 0,0°C. Proteggi i contatti elettrici inserendo la punta del sensore in un sacchettino di plastica sottile sigillato (facendo uscire l’aria), immergilo al centro del bicchiere e attendi 30–60 secondi finché il valore in kΩ sul multimetro si stabilizza.',
    warnHighEnrichment: 'Arricchimento elevato (+{gain}%): possibile carburazione grassa o interventi dei limiti di correzione ECU.',
    warnLowEcuTemp: 'Avviso soglia freddo: a {temp}°C reali la ECU legge {ecu}°C — rischio ingolfamento a freddo o errore diagnosi IAT (DTC/MIL).',

    sec2Title: '2. Obiettivo Prestazionale (Enrichment Target)',
    gainLabelPrefix: 'Incremento Carburante Desiderato:',
    gainRangeAria: 'Percentuale di incremento carburante desiderata',
    gainDecAria: 'Riduci incremento carburante di 0,1%',
    gainIncAria: 'Aumenta incremento carburante di 0,1%',
    gainNumAria: 'Percentuale esatta incremento carburante',
    kpiRTargetLbl: 'R25 Totale Target (Sostituzione)',
    kpiBTargetLbl: 'Beta Ideale (Curva Piatta)',
    kpiDtLbl: 'Shift Termico a 25°C (ΔT)',
    kpiAfrLbl: 'AFR Stimato nei Transitori',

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
    customSimToggle: 'Simula NTC già in possesso',
    customSimModeLabel: 'Topologia:',
    customSimR1Label: 'R1 (kΩ):',
    customSimR2Label: 'R2 (kΩ):',
    customSimInvalid: 'Inserisci valori positivi validi in kΩ per la simulazione NTC personalizzata.',
    simModeReplacePar: 'Interna — 2 NTC Parallelo',
    simModeReplaceSer: 'Interna — 2 NTC Serie',
    simModeReplaceSingle: 'Interna — NTC Singola',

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
    chartLegendTol: 'Banda Tolleranza ±{tol}%',
    chartAxisTemp: 'Temperatura Aria Reale (°C)',
    chartAxisEnrich: 'Arricchimento (%)',
    chartAxisResist: 'Resistenza (kΩ)',
    chartTooltipEnrich: '{temp}°C | Benzina: {gain} | ECU: {ecu}°C | Totale: {rtot} kΩ',
    chartTooltipResist: '{temp}°C | Modificata: {rtot} kΩ | OEM: {roem} kΩ',
    chartTipGain: 'Benzina',
    chartTipTarget: 'Target',
    chartTipEcu: 'Temp. ECU',
    chartTipModR: 'R Modificata',
    chartTipOemR: 'IAT OEM',

    simBarTitle: 'Parametri Simulazione Attiva',
    sec5Title: '5. Tabella Master di Collaudo col Multimetro (da 0°C a 40°C)',
    activeConfigPrefix: 'Configurazione attiva:',
    betaLabel: 'Beta reale delle NTC acquistate:',
    betaCustomLabel: 'Beta Personalizzato (K):',
    tolLabel: 'Tolleranza:',
    tolOff: 'Off',
    thTolRange: 'Range ±{tol}% (kΩ)',
    printOemLabel: 'Sensore OEM:',
    printTargetLabel: 'Target:',
    printSetupLabel: 'Setup Attivo:',
    printBetaLabel: 'Beta Collaudo:',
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
    footerLicense: 'Licenza: AGPLv3',
    footerPrivacyLink: 'Cookie e Privacy',
    footerCookieNote: 'Nessun cookie di tracciamento o profilazione: usa solo archiviazione locale tecnica necessaria (lingua e tema) e statistiche aggregate senza cookie tramite GoatCounter.',
    privacyModalTitle: 'Informativa Cookie e Privacy (UE / GDPR)',
    privacyCloseBtn: 'Chiudi',
    privacyNoCookiesTitle: '1. Nessun Cookie di Tracciamento o Profilazione',
    privacyNoCookiesBody: 'Questo sito non utilizza cookie pubblicitari, di profilazione, social o di tracciamento di terze parti, e non carica font o script pubblicitari esterni. Nessun dato personale viene venduto, profilato o usato per marketing dal titolare del sito.',
    privacyLocalStorageTitle: '2. Archiviazione Locale Tecnica Strettamente Necessaria',
    privacyLocalStorageBody: 'Per memorizzare le preferenze d’interfaccia scelte dall’utente direttamente nel browser, l’applicazione usa esclusivamente chiavi tecniche in localStorage: "super-iat-lang" (lingua EN/IT) e "super-iat-theme" (tema scuro/chiaro). Tali dati restano unicamente sul tuo dispositivo, non vengono inviati ad alcun server e possono essere eliminati in qualsiasi momento dalle impostazioni del browser. Ai sensi dell’art. 5(3) della Direttiva ePrivacy UE e delle Linee Guida del Garante Privacy, l’archiviazione strettamente tecnica non richiede un banner di consenso al tracciamento.',
    privacyAnalyticsTitle: '3. Statistiche Visite Senza Cookie (GoatCounter)',
    privacyAnalyticsBody: 'Per misurare il numero di visite in forma anonima e aggregata, questo sito utilizza GoatCounter (mgabriele.goatcounter.com, script da gc.zgo.at). GoatCounter non usa cookie né localStorage, non traccia gli utenti tra siti diversi e non memorizza indirizzi IP o dati personali identificativi. Raccoglie solo metriche aggregate essenziali come pagina vista, referrer, nazione approssimata, browser/sistema operativo e dimensione schermo (base giuridica: legittimo interesse ex art. 6(1)(f) GDPR; nessun banner cookie richiesto ex art. 5(3) Direttiva ePrivacy UE).',
    privacyHostingTitle: '4. Hosting (GitHub Pages)',
    privacyHostingBody: 'Quando il sito è ospitato su GitHub Pages, GitHub (GitHub, Inc.) può registrare automaticamente log tecnici del server (ad esempio indirizzo IP e data/ora della richiesta) esclusivamente per motivi di sicurezza e affidabilità del servizio, in conformità con l’informativa privacy di GitHub. Tutti i calcoli e i parametri inseriti vengono elaborati localmente nel tuo browser.',
    privacyRightsTitle: '5. Diritti dell’Interessato e Contatti',
    privacyRightsBody: 'Poiché questo strumento non raccoglie né conserva dati personali su server gestiti dall’autore, non esistono account né archivi personali da consultare, modificare o cancellare. È comunque possibile disabilitare il conteggio visite in qualsiasi momento tramite le protezioni del browser o ad-blocker. Per chiarimenti è possibile aprire una segnalazione nella repository GitHub indicata nel footer.',
    footerDisclaimer: 'Avviso Legale e Limitazione di Responsabilità: Questo strumento è fornito esclusivamente a scopo informativo, didattico e di collaudo al banco, "così com’è", senza alcuna garanzia di accuratezza, completezza o idoneità a uno scopo specifico. Nei limiti massimi consentiti dalla legge applicabile, l’autore e i collaboratori declinano ogni responsabilità per eventuali modifiche apportate ai veicoli, danni meccanici o elettronici, lesioni a persone o cose, decadenza della garanzia o perdite dirette e indirette derivanti dall’utilizzo di questi calcoli. La modifica del segnale del sensore temperatura aria aspirata (IAT) o della gestione elettronica di un veicolo a motore può alterare le emissioni, la sicurezza e la conformità tecnica, rendendo il mezzo non idoneo o non conforme alla circolazione su strada pubblica. Verificare sempre la carburazione (AFR) e i margini di sicurezza del motore, facendo espresso riferimento alle leggi locali, nazionali e alle norme di omologazione e revisione vigenti.',
    legalNoticeTitle: 'Avviso Legale e Esclusione di Responsabilità',
    legalNoticeBody: 'I calcoli sono forniti esclusivamente a scopo informativo, didattico e per test al banco o uso in circuito chiuso, senza alcuna garanzia. Non si assume alcuna responsabilità per modifiche effettuate su veicoli né per eventuali danni, malfunzionamenti o lesioni derivanti dal loro utilizzo. La modifica di veicoli a motore (incluso il segnale IAT/ECU) può alterare emissioni e omologazione e rendere il mezzo inadeguato o illegale alla circolazione su strada pubblica. Fare sempre riferimento alle leggi locali e nazionali vigenti prima dell’uso.',

    errROem: 'R25 OEM deve essere compreso tra {min} e {max} kΩ.',
    errBOem: 'Beta OEM deve essere compreso tra {min} e {max} K.',
    errGainPct: 'Incremento carburante deve essere compreso tra {min}% e {max}%.',
    errBTest: 'Beta NTC collaudo deve essere compreso tra {min} e {max} K.',
    errGeneric: 'Valore numerico non valido.',
    levelCustomBand: 'Livello {name}',

    wizToggleToWizard: 'Wizard',
    wizToggleToAdvanced: 'Avanzata',
    wizToggleAria: 'Passa tra Wizard Guidato e calcolatore Avanzato',
    copyPartsBtn: 'Copia NTC',
    copyPartsCopied: 'Copiati!',
    copyPartsAria: 'Copia la lista componenti NTC attiva',
    stickyTableBtn: 'Tabella',
    stickyTableAria: 'Vai alla tabella di collaudo multimetro',
    catalogBadgePrefix: 'Catalogo:',
    wizStepLabel: 'Passo {step} di {total}',
    wizStep1Short: 'Sensore',
    wizStep2Short: 'Obiettivo',
    wizStep3Short: 'Risultato',
    wizNext: 'Avanti',
    wizBack: 'Indietro',
    wizRestart: 'Ricomincia',
    wizOpenAdvanced: 'Apri in Avanzata',
    wizCopyList: 'Copia lista spesa',
    wizCopiedList: 'Lista copiata!',
    wizStep1Title: 'Che moto / sensore IAT hai?',
    wizStep1Sub: 'Scegli la curva del tuo sensore OEM. Se non la conosci, passa ad Avanzata per misurarlo col multimetro.',
    wizUnknownTitle: 'Non lo so / Misura col multimetro',
    wizStep1SelectHint: 'Tocca una moto / sensore qui sopra per continuare.',
    wizOemBtnLabel: 'OEM',
    wizOemBtnAria: 'Mostra i codici ricambio OEM per {name}',
    wizOemTipTitle: 'Codici OEM / Riferimento',
    wizOemTipNote: 'Verifica sempre connettore e curva sul manuale officina prima dell’acquisto.',
    wizUnknownDesc: 'Passa ad Avanzata con preset Personalizzato e calibrazione a 2 punti (ambiente + 0°C) sbloccata.',
    wizStep2Title: 'Quanto vuoi arricchire la carburazione?',
    wizStep2Sub: 'Seleziona il preset più adatto alla configurazione della tua moto.',
    wizResultTitle: 'La tua configurazione NTC consigliata',
    wizResultSub: 'Soluzione più semplice con valori standard E6 (1 NTC singola entro ±2,0%, altrimenti 2 in parallelo bilanciate), Beta consigliato e verifica rapida al banco.',
    wizBadgeSingle: '1x NTC Singola (E6)',
    wizBadgeParallel: '2x NTC Parallelo (E6)',
    wizBuyLabel: 'Componenti da acquistare (a 25°C)',
    wizEqLabel: 'R25 Equivalente',
    wizErrLabel: 'Errore vs Target',
    wizGainLabel: 'Incremento Reale (25°C)',
    wizAltHeading: 'Alternativa disponibile:',
    wizUseAltHint: 'Confronta tutte e 4 le opzioni e i componenti propri in modalità Avanzata.',
    wizBalancedNote: 'Coppia bilanciata selezionata ({rec}) al posto di {raw} sbilanciata (errore {recErr}% vs {rawErr}%) per maggiore reperibilità e coerenza.',
    wizFallbackNote: 'Fallback di sicurezza: mantenuta coppia sbilanciata ({rec}) perché la coppia bilanciata più vicina superava il limite di errore ±2,0% (errore grezzo {rawErr}%).',
    wizBetaTitle: 'Beta NTC consigliato (B25/85)',
    wizBetaIdealLbl: 'Beta ideale calcolato:',
    wizBetaRecBadge: 'Scelta Migliore',
    wizBetaEasyBadge: 'Più Facile da Trovare',
    wizBetaAvailEasy: 'Standard — reperibile ovunque',
    wizBetaAvailCommon: 'Comune — ampia disponibilità',
    wizBetaAvailSpecialty: 'Specifico — verifica scorte fornitore',
    wizBetaRangeLbl: 'Range arricchimento 0–40°C:',
    wizBetaDriftLbl: 'Deriva termica:',
    wizBetaSameNote: 'B = {beta} K è sia il Beta commerciale più vicino sia il più facile da trovare.',
    wizBenchTitle: 'Verifica rapida al multimetro (con B consigliato = {beta} K)',
    wizBench20: 'A 20°C ambiente',
    wizBench25: 'A 25°C ambiente',
    wizBenchOem: 'Sensore OEM:',
    wizBenchEcu: 'ECU legge:',
    wizCopyHeading: 'Super IAT Calculator — Lista Spesa',
    wizCopySensor: 'Sensore OEM',
    wizCopyTarget: 'Incremento Target',
    wizCopyMode: 'Soluzione',
    wizCopyParts: 'Acquista (a 25°C)',
    wizCopyBeta: 'Beta Consigliato',
    wizCopyEasyBeta: 'Beta Alternativo Facile',
    wizCopyBench: 'Verifica Banco (kΩ)',
    wizCopyErr: 'Errore vs Target',

    infoAriaSec1: 'Informazioni sui parametri del sensore IAT OEM',
    infoTipSec1: 'Seleziona il preset della tua moto per caricare resistenza nominale a 25°C (R25) e curva Beta (B25/85). Se il sensore non è in elenco, scegli Personalizzato per sbloccare la calibrazione a 2 punti col multimetro (una misura a temperatura ambiente e una in acqua e ghiaccio a 0°C).',
    infoAriaSec2: 'Informazioni sull’obiettivo di arricchimento',
    infoTipSec2: 'Imposta quanto carburante in più deve stimare la ECU simulando aria più fredda. Usa Base per moto stock, Medio per scarico omologato, Bilanciato (+7.2%) come standard o Power per scarico + filtro sportivo. Controlla eventuali avvisi sopra +10%.',
    infoAriaSec3: 'Informazioni sul matcher combinazioni NTC',
    infoTipSec3: 'Confronta termistori NTC commerciali per sostituzione interna diretta in 4 opzioni (parallelo, parallelo alt., serie, singola). Cambia catalogo tra E6 (più facili da trovare) e Commercial/E12/E24 (più precisione). I badge verdi indicano errore ≤2%.',
    infoAriaSimBar: 'Informazioni sui parametri di simulazione attiva',
    infoTipSimBar: 'Imposta il Beta reale delle NTC che acquisterai (3950 K è il più comune; il Beta Ideale mantiene l’arricchimento piatto tra 0°C e 40°C). La tolleranza (±1% o ±5%) mostra la banda reale su grafico e tabella.',
    infoAriaSec4: 'Informazioni sulla curva termica',
    infoTipSec4: 'Mostra come varia l’arricchimento (%) o la resistenza (kΩ) da 0°C a 40°C rispetto alla linea arancione del target. Trascina o tocca il grafico per leggere i valori esatti di temperatura ECU e kΩ a ogni temperatura.',
    infoAriaSec5: 'Informazioni sulla tabella di collaudo multimetro',
    infoTipSec5: 'Usa questa tabella per verificare i componenti col multimetro prima di montarli. Le righe evidenziate (20°C, 21°C, 25°C) corrispondono alla temperatura tipica d’officina. Esporta il CSV (punto e virgola in IT) o stampa la scheda A4.',
    infoAriaWiz1: 'Informazioni sulla scelta del sensore',
    infoTipWiz1: 'Seleziona la marca o famiglia del sensore IAT della tua moto. Se non lo conosci, tocca "Non lo so / Misura col multimetro" per passare alla calibrazione in modalità Avanzata.',
    infoAriaWiz2: 'Informazioni sulla scelta dell’obiettivo',
    infoTipWiz2: 'Scegli il livello più adatto alle modifiche di scarico e filtro aria. Bilanciato (+7.2%) è il punto di partenza più versatile per la maggior parte delle moto.',
    infoAriaWiz3: 'Informazioni sul risultato consigliato',
    infoTipWiz3: 'Il Wizard usa valori standard E6 (i più reperibili). Sceglie 1 NTC singola entro ±2,0% di errore, altrimenti 2 in parallelo bilanciate. Confronta il Beta migliore con il 3950 K e verifica col multimetro a 20°C o 25°C prima del montaggio.',
  }),
});

const PRESET_GROUP_LABELS = Object.freeze({
  en: Object.freeze({
    european: 'European / BMW / Marelli / Bosch',
    japanese: 'Japanese / Triumph / Denso / Keihin',
    universal: 'Aftermarket / Industrial / Custom',
  }),
  it: Object.freeze({
    european: 'Europee / BMW / Marelli / Bosch',
    japanese: 'Giapponesi / Triumph / Denso / Keihin',
    universal: 'Aftermarket / Industriali / Custom',
  }),
});

const PRESET_LABELS = Object.freeze({
  en: Object.freeze({
    bmw: 'BMW Motorrad (F800GS, R1200, K1200/1300) — 5.0 kΩ / B=3960K',
    italian_ktm: 'Ducati / KTM / Moto Guzzi / Aprilia (Marelli/Bosch) — 2.2 kΩ / B=3900K',
    marelli_ats: 'Magneti Marelli ATS04 / ATS05 (Ducati / Aprilia / MV) — 3.0 kΩ / B=4040K',
    bosch_039: 'Bosch 0 280 130 039 (NTC M12-L Motorsport) — 2.04 kΩ / B=3450K',
    bosch_085: 'Bosch 0 280 130 085 (Open-Element Airbox) — 1.98 kΩ / B=3370K',
    jp_denso: 'Honda / Yamaha / Kawasaki (Denso/Keihin) — 2.5 kΩ / B=3950K',
    suzuki_triumph: 'Suzuki / Triumph — 3.3 kΩ / B=3950K',
    denso_keihin_2k: 'Denso / Keihin Standard 2.0 kΩ — 2.0 kΩ / B=3950K',
    gm_delphi: 'GM / Delphi 25036751 (Standalone ECU / MegaSquirt) — 2.75 kΩ / B=3975K',
    industrial_10k: 'Industrial / Custom Sensors — 10.0 kΩ / B=3950K',
    ntc_10k_3435: 'Precision NTC 10 kΩ / B=3435K (Semitec 103AT / Vishay)',
    custom: 'Custom (Manual / Measured)',
  }),
  it: Object.freeze({
    bmw: 'BMW Motorrad (F800GS, R1200, K1200/1300) — 5.0 kΩ / B=3960K',
    italian_ktm: 'Ducati / KTM / Moto Guzzi / Aprilia (Marelli/Bosch) — 2.2 kΩ / B=3900K',
    marelli_ats: 'Magneti Marelli ATS04 / ATS05 (Ducati / Aprilia / MV) — 3.0 kΩ / B=4040K',
    bosch_039: 'Bosch 0 280 130 039 (NTC M12-L Motorsport) — 2.04 kΩ / B=3450K',
    bosch_085: 'Bosch 0 280 130 085 (Airbox Open-Element) — 1.98 kΩ / B=3370K',
    jp_denso: 'Honda / Yamaha / Kawasaki (Denso/Keihin) — 2.5 kΩ / B=3950K',
    suzuki_triumph: 'Suzuki / Triumph — 3.3 kΩ / B=3950K',
    denso_keihin_2k: 'Denso / Keihin Standard 2.0 kΩ — 2.0 kΩ / B=3950K',
    gm_delphi: 'GM / Delphi 25036751 (ECU Standalone / MegaSquirt) — 2.75 kΩ / B=3975K',
    industrial_10k: 'Sensori Industriali / Custom — 10.0 kΩ / B=3950K',
    ntc_10k_3435: 'NTC di Precisione 10 kΩ / B=3435K (Semitec 103AT / Vishay)',
    custom: 'Personalizzato (Manuale / Misurato)',
  }),
});

const PRESET_SHORT_NAMES = Object.freeze({
  en: Object.freeze({
    bmw: 'BMW Motorrad',
    italian_ktm: 'Ducati / KTM / Guzzi / Aprilia',
    marelli_ats: 'Marelli ATS04/05',
    bosch_039: 'Bosch 039',
    bosch_085: 'Bosch 085',
    jp_denso: 'Honda / Yamaha / Kawasaki',
    suzuki_triumph: 'Suzuki / Triumph',
    denso_keihin_2k: 'Denso / Keihin 2k',
    gm_delphi: 'GM / Delphi',
    industrial_10k: 'Custom 10 kΩ',
    ntc_10k_3435: 'NTC 10k B3435',
    custom: 'Custom',
  }),
  it: Object.freeze({
    bmw: 'BMW Motorrad',
    italian_ktm: 'Ducati / KTM / Guzzi / Aprilia',
    marelli_ats: 'Marelli ATS04/05',
    bosch_039: 'Bosch 039',
    bosch_085: 'Bosch 085',
    jp_denso: 'Honda / Yamaha / Kawasaki',
    suzuki_triumph: 'Suzuki / Triumph',
    denso_keihin_2k: 'Denso / Keihin 2k',
    gm_delphi: 'GM / Delphi',
    industrial_10k: 'Custom 10 kΩ',
    ntc_10k_3435: 'NTC 10k B3435',
    custom: 'Personalizzato',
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
    e6: 'Standard E6 NTCs (Easiest to Source)',
    commercial: 'Commercial NTCs (Full E12 + 2k/5k/20k/50k/200k)',
    e12: 'Full E12 Series + 5 kΩ',
    e24: 'Extended E24 Series (+ 5k / 50k)',
  }),
  it: Object.freeze({
    e6: 'NTC Standard E6 (Più Facili da Trovare)',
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
    custom_sim: '5. Custom NTC Bench Simulation (Owned Parts)',
  }),
  it: Object.freeze({
    replace_par_1: '1. Sostituzione Interna (2 NTC in Parallelo — Top Precisione)',
    replace_par_2: '2. Sostituzione Interna (Alternativa 2 NTC in Parallelo)',
    replace_ser_1: '3. Sostituzione Interna (2 NTC in Serie)',
    replace_single: '4. Sostituzione Interna (1 Sola NTC Singola)',
    custom_sim: '5. Simulazione NTC Personalizzata (Componenti Propri)',
  }),
});

const CONFIG_SHORT_TITLES = Object.freeze({
  en: Object.freeze({
    replace_par_1: 'Parallel Top',
    replace_par_2: 'Parallel Alt.',
    replace_ser_1: 'Internal Series',
    replace_single: 'Single NTC',
    custom_sim: 'Custom NTC',
  }),
  it: Object.freeze({
    replace_par_1: 'Parallelo Top',
    replace_par_2: 'Parallelo Alt.',
    replace_ser_1: 'Serie Interna',
    replace_single: 'NTC Singola',
    custom_sim: 'NTC Custom',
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
 * Detects initial locale from browser language preferences.
 * Returns 'it' only when the default/primary browser language is Italian; otherwise 'en'.
 * @param {readonly string[]|null|undefined} navLangs
 * @param {string|null|undefined} [navLang='']
 * @returns {'en'|'it'}
 */
export function detectBrowserLang(navLangs, navLang = '') {
  const primary = Array.isArray(navLangs) && navLangs.length > 0
    ? navLangs[0]
    : navLang;
  if (typeof primary === 'string' && primary.trim().toLowerCase().startsWith('it')) {
    return 'it';
  }
  return 'en';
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
 * Returns the localized OEM preset group label.
 * @param {string} lang
 * @param {string} groupId
 * @returns {string}
 */
export function getPresetGroupLabel(lang, groupId) {
  const locale = normalizeLang(lang);
  const fallback = OEM_PRESET_GROUPS.find((item) => item.id === groupId)?.label ?? groupId;
  return PRESET_GROUP_LABELS[locale]?.[groupId] ?? fallback;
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
 * Returns the localized short preset name.
 * @param {string} lang
 * @param {string} presetId
 * @returns {string}
 */
export function getPresetShortName(lang, presetId) {
  const locale = normalizeLang(lang);
  const fallback = OEM_PRESETS.find((item) => item.id === presetId)?.shortName ?? presetId;
  return PRESET_SHORT_NAMES[locale]?.[presetId] ?? fallback;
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