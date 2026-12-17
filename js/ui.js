/**
 * DOM rendering, state persistence, URL sharing, theme management, and CSV export.
 * All DOM updates use safe node APIs (zero innerHTML).
 */

import { renderCurveChart } from './chart.js';
import {
  BETA_PRESETS,
  DEFAULT_STATE,
  ENRICHMENT_LEVELS,
  HIGHLIGHT_TEMPERATURES_C,
  INPUT_LIMITS,
  OEM_PRESETS,
  SERIES_CATALOG,
} from './constants.js';
import {
  formatValidationError,
  getBetaPresetLabel,
  getConfigComponentLabel,
  getConfigShortTitle,
  getConfigTitle,
  getLevelSummary,
  getLevelText,
  getPresetLabel,
  getSeriesLabel,
  normalizeLang,
  t,
} from './i18n.js';
import {
  calculateTargetParams,
  computeThermalDrift,
  deriveR25FromMeasurement,
  findBestCombinations,
  findMatchingPreset,
  formatNominal,
  formatResistance,
  formatSigned,
  generateTestTable,
  validateCalculatorInputs,
} from './physics.js';

const STORAGE_LANG_KEY = 'super-iat-lang';
const STORAGE_THEME_KEY = 'super-iat-theme';
const VALID_CONFIG_IDS = new Set([
  'replace_par_1',
  'replace_par_2',
  'replace_ser_1',
  'replace_single',
  'ext_ser_par',
  'ext_ser_single',
]);

let lastRenderSnapshot = null;

/**
 * Safely reads a key from localStorage.
 * @param {string} key
 * @returns {string|null}
 */
function safeGetStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Safely writes a key to localStorage.
 * @param {string} key
 * @param {string} val
 */
function safeSetStorage(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export function loadStoredLang() {
  return normalizeLang(safeGetStorage(STORAGE_LANG_KEY));
}

export function saveStoredLang(lang) {
  safeSetStorage(STORAGE_LANG_KEY, normalizeLang(lang));
}

export function loadStoredTheme() {
  const saved = safeGetStorage(STORAGE_THEME_KEY);
  return saved === 'light' ? 'light' : 'dark';
}

export function saveStoredTheme(theme) {
  safeSetStorage(STORAGE_THEME_KEY, theme === 'light' ? 'light' : 'dark');
}

/**
 * Reads initial state overrides from URL query parameters.
 * @param {string} search
 * @returns {{ overrides: Partial<typeof DEFAULT_STATE>, hasExplicitLang: boolean }}
 */
export function readStateFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const overrides = {};
  let hasExplicitLang = false;

  const langParam = params.get('lang');
  if (langParam && (langParam.toLowerCase() === 'en' || langParam.toLowerCase() === 'it')) {
    overrides.lang = normalizeLang(langParam);
    hasExplicitLang = true;
  }

  const rParam = Number.parseFloat(params.get('r') ?? '');
  if (Number.isFinite(rParam) && rParam >= INPUT_LIMITS.rOemMin && rParam <= INPUT_LIMITS.rOemMax) {
    overrides.rOem = rParam;
  }

  const bParam = Number.parseFloat(params.get('b') ?? '');
  if (Number.isFinite(bParam) && bParam >= INPUT_LIMITS.bOemMin && bParam <= INPUT_LIMITS.bOemMax) {
    overrides.bOem = bParam;
  }

  const gParam = Number.parseFloat(params.get('g') ?? '');
  if (Number.isFinite(gParam) && gParam >= INPUT_LIMITS.gainMin && gParam <= INPUT_LIMITS.gainMax) {
    overrides.gainPct = Number(gParam.toFixed(1));
  }

  const sParam = params.get('s');
  if (sParam && Object.prototype.hasOwnProperty.call(SERIES_CATALOG, sParam)) {
    overrides.seriesKey = sParam;
  }

  const cParam = params.get('c');
  if (cParam && VALID_CONFIG_IDS.has(cParam)) {
    overrides.selectedConfigId = cParam;
  }

  const bpParam = params.get('bp');
  if (bpParam && BETA_PRESETS.some((item) => item.id === bpParam)) {
    overrides.betaPreset = bpParam;
  }

  const btParam = Number.parseFloat(params.get('bt') ?? '');
  if (Number.isFinite(btParam) && btParam >= INPUT_LIMITS.bTestMin && btParam <= INPUT_LIMITS.bTestMax) {
    overrides.bTestCustom = Math.round(btParam);
  }

  const mParam = params.get('m');
  if (mParam === 'enrichment' || mParam === 'resistance') {
    overrides.chartMode = mParam;
  }

  return { overrides, hasExplicitLang };
}

/**
 * Serializes the active setup into a shareable URL.
 * @param {typeof DEFAULT_STATE} state
 * @returns {string}
 */
export function buildShareUrl(state) {
  const url = new URL(window.location.href);
  const params = new URLSearchParams();
  params.set('lang', normalizeLang(state.lang));
  params.set('r', String(state.rOem));
  params.set('b', String(state.bOem));
  params.set('g', state.gainPct.toFixed(1));
  params.set('s', state.seriesKey);
  params.set('c', state.selectedConfigId);
  params.set('bp', state.betaPreset);
  if (state.betaPreset === 'custom') {
    params.set('bt', String(state.bTestCustom));
  }
  params.set('m', state.chartMode);
  url.search = params.toString();
  return url.toString();
}

/**
 * Applies the selected theme ('dark' or 'light') and swaps the GMG logo variant.
 * @param {'dark'|'light'} theme
 * @param {string} lang
 */
export function applyTheme(theme, lang) {
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = safeTheme;

  const logo = document.getElementById('brand_logo');
  if (logo) {
    logo.setAttribute('src', safeTheme === 'light' ? './assets/gmg-logo.svg' : './assets/gmg-logo-dark.svg');
  }

  const themeBtn = document.getElementById('btn_theme');
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', String(safeTheme === 'light'));
    themeBtn.textContent = t(lang, safeTheme === 'light' ? 'themeToDark' : 'themeToLight');
  }
}

/**
 * Updates static DOM text, placeholders, aria-labels, and select option labels for the active locale.
 * @param {string} lang
 * @param {number|null} [bIdeal=null]
 */
export function applyLanguage(lang, bIdeal = null) {
  const locale = normalizeLang(lang);
  document.documentElement.lang = locale;
  document.title = t(locale, 'pageTitle');

  for (const el of document.querySelectorAll('[data-i18n]')) {
    const key = el.getAttribute('data-i18n');
    if (key) {
      el.textContent = t(locale, key);
    }
  }

  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) {
      el.setAttribute('placeholder', t(locale, key));
    }
  }

  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    const key = el.getAttribute('data-i18n-aria');
    if (key) {
      el.setAttribute('aria-label', t(locale, key));
    }
  }

  const logo = document.getElementById('brand_logo');
  if (logo) {
    logo.setAttribute('alt', t(locale, 'brandLogoAlt'));
  }

  // Update level preset button labels
  const levelBtnMap = {
    base: 'btn_base',
    medium: 'btn_medium',
    balanced: 'btn_balanced',
    power: 'btn_power',
  };
  for (const level of ENRICHMENT_LEVELS) {
    const btn = document.getElementById(levelBtnMap[level.id]);
    if (!btn) continue;
    const text = getLevelText(locale, level.id);
    const nameEl = btn.querySelector('.lvl-name');
    const descEl = btn.querySelector('.lvl-desc');
    if (nameEl) nameEl.textContent = text.name;
    if (descEl) descEl.textContent = text.desc;
  }

  // Update language toggle active states
  const btnEn = document.getElementById('lang_btn_en');
  const btnIt = document.getElementById('lang_btn_it');
  if (btnEn) {
    btnEn.classList.toggle('is-active', locale === 'en');
    btnEn.setAttribute('aria-pressed', String(locale === 'en'));
  }
  if (btnIt) {
    btnIt.classList.toggle('is-active', locale === 'it');
    btnIt.setAttribute('aria-pressed', String(locale === 'it'));
  }

  // Refresh theme toggle text in the newly selected language
  const currentTheme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  applyTheme(currentTheme, locale);

  // Rebuild select option labels while preserving selected values
  populateLocalizedSelects(locale, bIdeal);
}

/**
 * Rebuilds option elements for OEM preset, series catalog, and Beta test presets.
 * @param {string} lang
 * @param {number|null} [bIdeal=null]
 */
export function populateLocalizedSelects(lang, bIdeal = null) {
  const presetSelect = document.getElementById('preset');
  if (presetSelect) {
    const prev = presetSelect.value;
    const options = OEM_PRESETS.map((item) => {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = getPresetLabel(lang, item.id);
      return opt;
    });
    presetSelect.replaceChildren(...options);
    if (prev && OEM_PRESETS.some((item) => item.id === prev)) {
      presetSelect.value = prev;
    }
  }

  const seriesSelect = document.getElementById('series_select');
  if (seriesSelect) {
    const prev = seriesSelect.value;
    const options = Object.keys(SERIES_CATALOG).map((key) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = getSeriesLabel(lang, key);
      return opt;
    });
    seriesSelect.replaceChildren(...options);
    if (prev && Object.prototype.hasOwnProperty.call(SERIES_CATALOG, prev)) {
      seriesSelect.value = prev;
    }
  }

  const betaSelect = document.getElementById('b_test_preset');
  if (betaSelect) {
    const prev = betaSelect.value;
    const options = BETA_PRESETS.map((item) => {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = getBetaPresetLabel(lang, item.id, bIdeal);
      return opt;
    });
    betaSelect.replaceChildren(...options);
    if (prev && BETA_PRESETS.some((item) => item.id === prev)) {
      betaSelect.value = prev;
    }
  }
}

/**
 * Resolves the active test Beta value from preset and custom input.
 * @param {typeof DEFAULT_STATE} state
 * @param {number} bIdeal
 * @returns {number}
 */
export function resolveBTest(state, bIdeal) {
  if (state.betaPreset === 'ideal') {
    return bIdeal;
  }
  if (state.betaPreset === 'custom') {
    return state.bTestCustom;
  }
  const parsed = Number.parseFloat(state.betaPreset);
  return Number.isFinite(parsed) ? parsed : 4250;
}

/**
 * Syncs input controls with the state object.
 * @param {typeof DEFAULT_STATE} state
 */
export function syncControlsFromState(state) {
  const presetEl = document.getElementById('preset');
  const rOemEl = document.getElementById('r_oem');
  const bOemEl = document.getElementById('b_oem');
  const gainEl = document.getElementById('gain');
  const seriesEl = document.getElementById('series_select');
  const betaPresetEl = document.getElementById('b_test_preset');
  const betaCustomEl = document.getElementById('b_test_custom');
  const betaCustomWrap = document.getElementById('b_test_custom_wrap');

  if (presetEl) presetEl.value = state.presetId;
  if (rOemEl && document.activeElement !== rOemEl) rOemEl.value = String(state.rOem);
  if (bOemEl && document.activeElement !== bOemEl) bOemEl.value = String(state.bOem);
  if (gainEl) gainEl.value = String(state.gainPct);
  if (seriesEl) seriesEl.value = state.seriesKey;
  if (betaPresetEl) betaPresetEl.value = state.betaPreset;
  if (betaCustomEl && document.activeElement !== betaCustomEl) betaCustomEl.value = String(state.bTestCustom);
  if (betaCustomWrap) betaCustomWrap.hidden = state.betaPreset !== 'custom';
}

/**
 * Renders validation errors without corrupting previously valid calculation tables.
 * @param {string} lang
 * @param {Array<{ field: string, min: number, max: number, message?: string }>} errors
 */
function renderValidationErrors(lang, errors) {
  const alertBox = document.getElementById('validation_alert');
  const listEl = document.getElementById('validation_list');
  if (!alertBox || !listEl) return;

  if (errors.length === 0) {
    alertBox.hidden = true;
    listEl.replaceChildren();
    return;
  }

  const items = errors.map((err) => {
    const li = document.createElement('li');
    li.textContent = formatValidationError(lang, err);
    return li;
  });
  listEl.replaceChildren(...items);
  alertBox.hidden = false;
}

/**
 * Returns the badge CSS class matching precision severity.
 * @param {'ok'|'warn'|'high'} severity
 * @returns {string}
 */
function severityBadgeClass(severity) {
  if (severity === 'ok') return 'badge badge-green';
  if (severity === 'warn') return 'badge badge-amber';
  return 'badge badge-red';
}

/**
 * Renders the selectable commercial NTC combination table (Section 3).
 * @param {{
 *   configs: ReturnType<typeof findBestCombinations>,
 *   selectedConfigId: string,
 *   lang: string,
 *   onSelectConfig: (configId: string) => void
 * }} params
 */
function renderMatchTable({ configs, selectedConfigId, lang, onSelectConfig }) {
  const tbody = document.getElementById('match_tbody');
  if (!tbody) return;

  const rows = configs.map((cfg) => {
    const isSelected = cfg.id === selectedConfigId;
    const tr = document.createElement('tr');
    tr.className = isSelected ? 'config-row is-selected' : 'config-row';
    tr.dataset.configId = cfg.id;

    // Radio column
    const tdRadio = document.createElement('td');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'config_select';
    radio.value = cfg.id;
    radio.checked = isSelected;
    radio.setAttribute('aria-label', t(lang, 'selectConfigAria', { title: getConfigTitle(lang, cfg.id) }));
    radio.addEventListener('change', () => onSelectConfig(cfg.id));
    tdRadio.appendChild(radio);

    // Title column
    const tdTitle = document.createElement('td');
    const titleStrong = document.createElement('strong');
    titleStrong.textContent = getConfigTitle(lang, cfg.id);
    tdTitle.appendChild(titleStrong);

    // Components column
    const tdComp = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = severityBadgeClass(cfg.severity);
    badge.textContent = getConfigComponentLabel(lang, cfg);
    tdComp.appendChild(badge);

    // Equivalent R25 column
    const tdEq = document.createElement('td');
    const eqStrong = document.createElement('strong');
    eqStrong.textContent = `${formatResistance(cfg.eqR25, 2)} kΩ`;
    tdEq.appendChild(eqStrong);

    // Error vs Target column
    const tdErr = document.createElement('td');
    tdErr.textContent = `${formatSigned(cfg.errPct, 2)}%`;

    // Actual Fuel Gain column
    const tdGain = document.createElement('td');
    const gainStrong = document.createElement('strong');
    gainStrong.textContent = `${formatSigned(cfg.actualGainPct, 2)}%`;
    tdGain.appendChild(gainStrong);

    tr.append(tdRadio, tdTitle, tdComp, tdEq, tdErr, tdGain);

    tr.addEventListener('click', (evt) => {
      if (evt.target !== radio) {
        onSelectConfig(cfg.id);
      }
    });

    return tr;
  });

  tbody.replaceChildren(...rows);
}

/**
 * Returns the dynamic column descriptor list for Table 5 based on active configuration mode.
 * @param {string} lang
 * @param {{ mode: string, r1: number, r2: number|null }} config
 * @returns {Array<{ key: string, label: string, format: (row: any) => string, cellClass?: string }>}
 */
function buildTestColumns(lang, config) {
  const r1Nom = formatNominal(config.r1);
  const r2Nom = config.r2 !== null && config.r2 !== undefined ? formatNominal(config.r2) : '';

  const baseCols = [
    {
      key: 'tempC',
      label: t(lang, 'thTempReal'),
      format: (row) => `${row.tempC} °C`,
    },
    {
      key: 'rOem',
      label: t(lang, 'thOemIat'),
      format: (row) => formatResistance(row.rOem, 2),
    },
  ];

  if (config.mode === 'replace_parallel' || config.mode === 'replace_series') {
    const modLabelKey = config.mode === 'replace_parallel' ? 'thModParallel' : 'thModSeries';
    baseCols.push(
      {
        key: 'r1',
        label: t(lang, 'thNtc1Num', { r1: r1Nom }),
        format: (row) => formatResistance(row.r1, 2),
      },
      {
        key: 'r2',
        label: t(lang, 'thNtc2Num', { r2: r2Nom }),
        format: (row) => formatResistance(row.r2, 2),
      },
      {
        key: 'rTotal',
        label: t(lang, modLabelKey, { r1: r1Nom, r2: r2Nom }),
        format: (row) => formatResistance(row.rTotal, 2),
        cellClass: 'cell-accent',
      }
    );
  } else if (config.mode === 'replace_single') {
    baseCols.push({
      key: 'rTotal',
      label: t(lang, 'thNtc1Single', { r1: r1Nom }),
      format: (row) => formatResistance(row.rTotal, 2),
      cellClass: 'cell-accent',
    });
  } else if (config.mode === 'external_series_parallel') {
    baseCols.push(
      {
        key: 'r1',
        label: t(lang, 'thNtc1Num', { r1: r1Nom }),
        format: (row) => formatResistance(row.r1, 2),
      },
      {
        key: 'r2',
        label: t(lang, 'thNtc2Num', { r2: r2Nom }),
        format: (row) => formatResistance(row.r2, 2),
      },
      {
        key: 'rAddon',
        label: t(lang, 'thModParallel', { r1: r1Nom, r2: r2Nom }),
        format: (row) => formatResistance(row.rAddon, 2),
      },
      {
        key: 'rTotal',
        label: t(lang, 'thModTotal'),
        format: (row) => formatResistance(row.rTotal, 2),
        cellClass: 'cell-accent',
      }
    );
  } else if (config.mode === 'external_series_single') {
    baseCols.push(
      {
        key: 'r1',
        label: t(lang, 'thNtc1Single', { r1: r1Nom }),
        format: (row) => formatResistance(row.r1, 2),
      },
      {
        key: 'rTotal',
        label: t(lang, 'thModTotal'),
        format: (row) => formatResistance(row.rTotal, 2),
        cellClass: 'cell-accent',
      }
    );
  }

  baseCols.push(
    {
      key: 'tEcuC',
      label: t(lang, 'thEcuTemp'),
      format: (row) => `${row.tEcuC.toFixed(1)} °C (${formatSigned(row.deltaTC, 1)}°C)`,
    },
    {
      key: 'enrichmentPct',
      label: t(lang, 'thFuelGain'),
      format: (row) => `${formatSigned(row.enrichmentPct, 2)}%`,
      cellClass: 'cell-green',
    }
  );

  return baseCols;
}

/**
 * Renders the multimeter test table (Section 5) with topology-aware columns.
 * @param {{
 *   rows: ReturnType<typeof generateTestTable>,
 *   config: { id: string, mode: string, r1: number, r2: number|null, addonR25: number },
 *   lang: string
 * }} params
 */
function renderTestTable({ rows, config, lang }) {
  const thead = document.getElementById('test_thead');
  const tbody = document.getElementById('test_tbody');
  const badgeEl = document.getElementById('active_config_badge');
  if (!thead || !tbody) return;

  if (badgeEl) {
    const shortName = getConfigShortTitle(lang, config.id);
    const compLabel = getConfigComponentLabel(lang, config);
    badgeEl.textContent = `${t(lang, 'activeConfigPrefix')} ${shortName} (${compLabel})`;
  }

  const columns = buildTestColumns(lang, config);

  const headTr = document.createElement('tr');
  for (const col of columns) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = col.label;
    headTr.appendChild(th);
  }
  thead.replaceChildren(headTr);

  const bodyRows = rows.map((row) => {
    const tr = document.createElement('tr');
    if (HIGHLIGHT_TEMPERATURES_C.has(row.tempC)) {
      tr.className = 'is-highlight';
    }
    for (const col of columns) {
      const td = document.createElement('td');
      if (col.cellClass) {
        td.className = col.cellClass;
      }
      td.textContent = col.format(row);
      tr.appendChild(td);
    }
    return tr;
  });
  tbody.replaceChildren(...bodyRows);
}

/**
 * Updates the active state on the chart mode toggle buttons.
 * @param {'enrichment'|'resistance'} chartMode
 */
function syncChartModeButtons(chartMode) {
  const btnEnrich = document.getElementById('chart_btn_enrichment');
  const btnResist = document.getElementById('chart_btn_resistance');
  if (btnEnrich) {
    btnEnrich.classList.toggle('is-active', chartMode === 'enrichment');
    btnEnrich.setAttribute('aria-pressed', String(chartMode === 'enrichment'));
  }
  if (btnResist) {
    btnResist.classList.toggle('is-active', chartMode === 'resistance');
    btnResist.setAttribute('aria-pressed', String(chartMode === 'resistance'));
  }
}

/**
 * Runs input validation, recalculates physics, and updates the entire UI.
 * @param {typeof DEFAULT_STATE} state
 * @param {{ onSelectConfig: (configId: string) => void }} callbacks
 */
export function renderApp(state, { onSelectConfig }) {
  const locale = normalizeLang(state.lang);

  // Validate primary inputs (and custom Beta if active)
  const bTestCheck = state.betaPreset === 'custom' ? state.bTestCustom : null;
  const validation = validateCalculatorInputs({
    rOem: state.rOem,
    bOem: state.bOem,
    gainPct: state.gainPct,
    bTest: bTestCheck,
  });

  renderValidationErrors(locale, validation.errors);
  if (!validation.valid) {
    return;
  }

  const target = calculateTargetParams({
    rOem: state.rOem,
    bOem: state.bOem,
    gainPct: state.gainPct,
  });

  // Update the "ideal" option text dynamically to include exact calculated B_ideal
  const betaSelect = document.getElementById('b_test_preset');
  if (betaSelect) {
    const idealOpt = betaSelect.querySelector('option[value="ideal"]');
    if (idealOpt) {
      idealOpt.textContent = getBetaPresetLabel(locale, 'ideal', target.bIdeal);
    }
  }

  const seriesEntry = SERIES_CATALOG[state.seriesKey] ?? SERIES_CATALOG.commercial;
  const configs = findBestCombinations({
    rOem: state.rOem,
    bOem: state.bOem,
    rTarget: target.rTarget,
    rSeries: target.rSeries,
    seriesValues: seriesEntry.values,
  });

  const activeConfig = configs.find((cfg) => cfg.id === state.selectedConfigId) ?? configs[0];
  state.selectedConfigId = activeConfig.id;

  const bTest = resolveBTest(state, target.bIdeal);
  const testRows = generateTestTable({
    config: activeConfig,
    rOem: state.rOem,
    bOem: state.bOem,
    bTest,
  });
  const drift = computeThermalDrift(testRows);

  // Update enrichment readout & level buttons
  const gainLbl = document.getElementById('gain_lbl');
  if (gainLbl) {
    gainLbl.textContent = `+${state.gainPct.toFixed(1)}% (${getLevelSummary(locale, state.gainPct)})`;
  }

  const levelBtnMap = {
    base: 'btn_base',
    medium: 'btn_medium',
    balanced: 'btn_balanced',
    power: 'btn_power',
  };
  for (const level of ENRICHMENT_LEVELS) {
    const btn = document.getElementById(levelBtnMap[level.id]);
    if (btn) {
      const active = Math.abs(state.gainPct - level.gain) < 0.15;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  // Update KPIs
  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };
  setTxt('kpi_r_target', `${target.rTarget.toFixed(2)} kΩ`);
  setTxt('kpi_b_target', `${target.bIdeal} K`);
  setTxt('kpi_dt', `${target.deltaTC.toFixed(1)} °C`);
  setTxt('kpi_afr', `${target.afr.toFixed(2)} : 1`);
  setTxt('kpi_r_series', `${target.rSeries.toFixed(2)} kΩ`);

  // Render Table 3
  renderMatchTable({
    configs,
    selectedConfigId: activeConfig.id,
    lang: locale,
    onSelectConfig,
  });

  // Render Section 4 chart & drift summary
  syncChartModeButtons(state.chartMode);
  const driftEl = document.getElementById('drift_summary');
  if (driftEl) {
    driftEl.textContent = t(locale, 'driftSummary', {
      min: formatSigned(drift.minPct, 2),
      max: formatSigned(drift.maxPct, 2),
      drift: drift.driftPct.toFixed(2),
    });
  }
  const chartBox = document.getElementById('thermal_chart');
  if (chartBox) {
    renderCurveChart(chartBox, {
      rows: testRows,
      targetGainPct: state.gainPct,
      config: activeConfig,
      bTest,
      viewMode: state.chartMode,
      lang: locale,
    });
  }

  // Render Section 5 table
  renderTestTable({
    rows: testRows,
    config: activeConfig,
    lang: locale,
  });

  lastRenderSnapshot = {
    state: { ...state },
    target,
    activeConfig,
    bTest,
    testRows,
  };
}

/**
 * Handles deriving OEM R25 from an ambient multimeter resistance reading.
 * @param {typeof DEFAULT_STATE} state
 * @param {() => void} onUpdated
 */
export function handleDeriveOem(state, onUpdated) {
  const locale = normalizeLang(state.lang);
  const measREl = document.getElementById('meas_r');
  const measTEl = document.getElementById('meas_t');
  const feedbackEl = document.getElementById('derive_feedback');

  const rawR = measREl ? Number.parseFloat(measREl.value) : Number.NaN;
  const rawT = measTEl ? Number.parseFloat(measTEl.value) : Number.NaN;

  const setFeedback = (text, kind) => {
    if (!feedbackEl) return;
    feedbackEl.textContent = text;
    feedbackEl.className = `derive-feedback is-${kind}`;
  };

  if (!Number.isFinite(rawR) || !Number.isFinite(rawT)) {
    setFeedback(t(locale, 'deriveMissing'), 'error');
    return;
  }

  try {
    const derived = deriveR25FromMeasurement(rawR, rawT, state.bOem);
    const rounded = Number(derived.toFixed(2));
    state.rOem = rounded;
    state.presetId = findMatchingPreset(state.rOem, state.bOem);

    const rOemEl = document.getElementById('r_oem');
    const presetEl = document.getElementById('preset');
    if (rOemEl) rOemEl.value = rounded.toFixed(2);
    if (presetEl) presetEl.value = state.presetId;

    setFeedback(t(locale, 'deriveSuccess', { r25: rounded.toFixed(2) }), 'success');
    onUpdated();
  } catch {
    setFeedback(
      t(locale, 'deriveRangeError', {
        rMin: INPUT_LIMITS.measRMin,
        rMax: INPUT_LIMITS.measRMax,
        tMin: INPUT_LIMITS.measTMin,
        tMax: INPUT_LIMITS.measTMax,
        bMin: INPUT_LIMITS.bOemMin,
        bMax: INPUT_LIMITS.bOemMax,
      }),
      'error'
    );
  }
}

/**
 * Escapes a value according to RFC-4180 CSV rules.
 * @param {string|number} val
 * @returns {string}
 */
function csvCell(val) {
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Exports the current multimeter test table as an Excel-friendly UTF-8 BOM CSV file.
 * @param {string} lang
 */
export function exportCurrentCsv(lang) {
  if (!lastRenderSnapshot) return;
  const locale = normalizeLang(lang);
  const { state, target, activeConfig, bTest, testRows } = lastRenderSnapshot;
  const columns = buildTestColumns(locale, activeConfig);

  const lines = [
    [t(locale, 'csvMetaSetup'), `${getConfigTitle(locale, activeConfig.id)} — ${getConfigComponentLabel(locale, activeConfig)}`].map(csvCell).join(','),
    [t(locale, 'csvMetaOem'), `${state.rOem.toFixed(2)} kOhm / B=${state.bOem} K`].map(csvCell).join(','),
    [t(locale, 'csvMetaTarget'), `+${target.gainPct.toFixed(1)}%`].map(csvCell).join(','),
    [t(locale, 'csvMetaBetaTest'), `${bTest} K`].map(csvCell).join(','),
    '',
    columns.map((col) => csvCell(col.label)).join(','),
    ...testRows.map((row) => columns.map((col) => csvCell(col.format(row))).join(',')),
  ];

  const bom = '\uFEFF';
  const blob = new Blob([bom, lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = t(locale, 'csvFilename');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Copies a shareable configuration URL to the clipboard with transient button feedback.
 * @param {typeof DEFAULT_STATE} state
 * @param {HTMLButtonElement} btnEl
 */
export async function copyShareLink(state, btnEl) {
  const locale = normalizeLang(state.lang);
  const url = buildShareUrl(state);

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      throw new Error('Clipboard API unavailable');
    }
    if (btnEl) {
      btnEl.textContent = t(locale, 'shareCopied');
      btnEl.classList.add('is-copied');
      window.setTimeout(() => {
        btnEl.textContent = t(normalizeLang(state.lang), 'shareSetup');
        btnEl.classList.remove('is-copied');
      }, 2000);
    }
  } catch {
    // Fallback prompt or transient status
    window.history.replaceState(null, '', url);
    if (btnEl) {
      btnEl.textContent = t(locale, 'shareFailed');
      window.setTimeout(() => {
        btnEl.textContent = t(normalizeLang(state.lang), 'shareSetup');
      }, 2000);
    }
  }
}

export function getLastSnapshot() {
  return lastRenderSnapshot;
}
