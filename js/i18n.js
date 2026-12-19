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
    deriveLabel: 'Derive OEM R25 from Multimeter Reading (if unknown)',
    measRPlaceholder: 'kΩ reading',
    measTPlaceholder: 'Room temp °C',
    measRAria: 'Measured resistance in kilohms',
    measTAria: 'Ambient temperature in degrees Celsius',
    deriveBtn: 'Calc R25',
    deriveMissing: 'Enter both measured resistance (kΩ) and ambient temperature (°C).',
    deriveRangeError: 'Measurement out of range: check kΩ ({rMin}–{rMax}), temp ({tMin}–{tMax} °C), and Beta ({bMin}–{bMax} K).',
    deriveSuccess: 'Derived OEM R25 at 25°C: {r25} kΩ (preset: {preset}).',
    deriveMode1pt: '1-pt (R25)',
    deriveMode2pt: '2-pt (R25 + B)',
    deriveModeAria: 'Calibration method',
    measR2Placeholder: 'kΩ reading 2',
    measT2Placeholder: 'Temp 2 °C',
    measR2Aria: 'Second measured resistance in kilohms',
    measT2Aria: 'Second temperature in degrees Celsius',
    derive2ptBtn: 'Calc R25 & B',
    derive2ptMissing: 'Enter both pairs of readings: (R1, T1) and (R2, T2).',
    derive2ptSuccess: 'Derived OEM R25 = {r25} kΩ and Beta = {beta} K (preset: {preset}).',
    derive2ptError: 'Invalid 2-point reading: ensure |T1 − T2| ≥ 1°C and resistance drops as temperature rises (Beta {bMin}–{bMax} K).',
    deriveDisabledHint: 'Select the Custom preset to calibrate from multimeter readings.',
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
    footerDisclaimer: 'Technical calculation reference for bench testing and motorsport tuning. Always monitor AFR and combustion safety when altering intake air temperature signals.',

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
    wizUnknownDesc: 'Switch to Advanced mode with Custom preset and 1-pt / 2-pt calibration unlocked.',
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
    deriveLabel: 'Calcola R25 Originale da misura col multimetro (se sconosciuta)',
    measRPlaceholder: 'kΩ letti col tester',
    measTPlaceholder: 'Temp °C stanza',
    measRAria: 'Resistenza misurata in kilohm',
    measTAria: 'Temperatura ambiente in gradi Celsius',
    deriveBtn: 'Calcola R25',
    deriveMissing: 'Inserisci sia i kΩ letti col tester sia la temperatura ambiente (°C).',
    deriveRangeError: 'Misura fuori intervallo: verifica kΩ ({rMin}–{rMax}), temp ({tMin}–{tMax} °C) e Beta ({bMin}–{bMax} K).',
    deriveSuccess: 'R25 originale calcolata a 25°C: {r25} kΩ (preset: {preset}).',
    deriveMode1pt: '1 pt (R25)',
    deriveMode2pt: '2 pt (R25 + B)',
    deriveModeAria: 'Metodo di calibrazione',
    measR2Placeholder: 'kΩ lettura 2',
    measT2Placeholder: 'Temp 2 °C',
    measR2Aria: 'Seconda resistenza misurata in kilohm',
    measT2Aria: 'Seconda temperatura in gradi Celsius',
    derive2ptBtn: 'Calcola R25 e B',
    derive2ptMissing: 'Inserisci entrambe le coppie di misure: (R1, T1) e (R2, T2).',
    derive2ptSuccess: 'Calcolati R25 OEM = {r25} kΩ e Beta = {beta} K (preset: {preset}).',
    derive2ptError: 'Misure a 2 punti non valide: verifica |T1 − T2| ≥ 1°C e che la resistenza scenda salendo di temperatura (Beta {bMin}–{bMax} K).',
    deriveDisabledHint: 'Seleziona il preset Personalizzato per calibrare col multimetro.',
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
    footerDisclaimer: 'Strumento di calcolo tecnico per banco prova e uso agonistico/pista. Verificare sempre rapporto stechiometrico (AFR) e margini di sicurezza motore.',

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
    wizUnknownDesc: 'Passa ad Avanzata con preset Personalizzato e calibrazione 1-pt / 2-pt sbloccata.',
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
