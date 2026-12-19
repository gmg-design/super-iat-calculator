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
  OEM_PRESET_GROUPS,
  OEM_PRESETS,
  SERIES_CATALOG,
  TOLERANCE_OPTIONS,
} from './constants.js';
import {
  formatValidationError,
  getBetaPresetLabel,
  getConfigComponentLabel,
  getConfigShortTitle,
  getConfigTitle,
  getLevelSummary,
  getLevelText,
  getPresetGroupLabel,
  getPresetLabel,
  getPresetShortName,
  getSeriesLabel,
  normalizeLang,
  t,
} from './i18n.js';
import {
  buildCustomConfig,
  calculateTargetParams,
  computeThermalDrift,
  deriveOemFromTwoPoints,
  evaluateSafetyWarnings,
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
  'custom_sim',
]);
const VALID_CUSTOM_MODES = new Set([
  'replace_parallel',
  'replace_series',
  'replace_single',
]);

const SVG_NS = 'http://www.w3.org/2000/svg';
const ICON_PATHS = Object.freeze({
  copy: [
    ['rect', { x: '9', y: '9', width: '13', height: '13', rx: '2' }],
    ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
  ],
  print: [
    ['polyline', { points: '6 9 6 2 18 2 18 9' }],
    ['path', { d: 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2' }],
    ['rect', { x: '6', y: '14', width: '12', height: '8' }],
  ],
  check: [
    ['polyline', { points: '20 6 9 17 4 12' }],
  ],
  restart: [
    ['path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' }],
    ['polyline', { points: '3 3 3 8 8 8' }],
  ],
  alertTriangle: [
    ['path', { d: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' }],
    ['line', { x1: '12', y1: '9', x2: '12', y2: '13' }],
    ['line', { x1: '12', y1: '17', x2: '12.01', y2: '17' }],
  ],
  info: [
    ['circle', { cx: '12', cy: '12', r: '10' }],
    ['line', { x1: '12', y1: '16', x2: '12', y2: '12' }],
    ['line', { x1: '12', y1: '8', x2: '12.01', y2: '8' }],
  ],
  arrowLeft: [
    ['line', { x1: '19', y1: '12', x2: '5', y2: '12' }],
    ['polyline', { points: '12 19 5 12 12 5' }],
  ],
  arrowRight: [
    ['line', { x1: '5', y1: '12', x2: '19', y2: '12' }],
    ['polyline', { points: '12 5 19 12 12 19' }],
  ],
  barcode: [
    ['line', { x1: '3', y1: '5', x2: '3', y2: '19' }],
    ['line', { x1: '7', y1: '5', x2: '7', y2: '19' }],
    ['line', { x1: '11', y1: '5', x2: '11', y2: '19' }],
    ['line', { x1: '14', y1: '5', x2: '14', y2: '19' }],
    ['line', { x1: '18', y1: '5', x2: '18', y2: '19' }],
    ['line', { x1: '21', y1: '5', x2: '21', y2: '19' }],
  ],
});

/**
 * Creates a crisp inline SVG icon via DOM namespace APIs (zero innerHTML).
 * @param {keyof typeof ICON_PATHS} name
 * @param {string} [className='ui-icon']
 * @returns {SVGSVGElement}
 */
export function createUiIcon(name, className = 'ui-icon') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const shapes = ICON_PATHS[name] ?? [];
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
    svg.appendChild(node);
  }
  return svg;
}

/**
 * Sets button label text while preserving nested SVG icons.
 * @param {HTMLElement|null} btnEl
 * @param {string} text
 */
function setButtonLabel(btnEl, text) {
  if (!btnEl) return;
  const label = btnEl.querySelector('.btn-label, .btn-label-keep');
  if (label) {
    label.textContent = text;
  } else {
    btnEl.textContent = text;
  }
}

let lastRenderSnapshot = null;
let deriveFeedbackState = null;
let activeSelectConfigHandler = null;
let shareResetTimer = null;
let copyPartsResetTimer = null;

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
  const saved = safeGetStorage(STORAGE_LANG_KEY);
  if (typeof saved === 'string') {
    const clean = saved.trim().toLowerCase().slice(0, 2);
    if (clean === 'en' || clean === 'it') {
      return clean;
    }
  }
  return null;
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

  const tolParam = Number.parseInt(params.get('tol') ?? '', 10);
  if (TOLERANCE_OPTIONS.includes(tolParam)) {
    overrides.tolerancePct = tolParam;
  }

  if (params.get('cs') === '1') {
    overrides.customSimEnabled = true;
    const cmParam = params.get('cm');
    if (cmParam && VALID_CUSTOM_MODES.has(cmParam)) {
      overrides.customSimMode = cmParam;
    }
    const cr1Param = Number.parseFloat(params.get('cr1') ?? '');
    if (Number.isFinite(cr1Param) && cr1Param > 0 && cr1Param <= 500) {
      overrides.customSimR1 = cr1Param;
    }
    const cr2Param = Number.parseFloat(params.get('cr2') ?? '');
    if (Number.isFinite(cr2Param) && cr2Param > 0 && cr2Param <= 500) {
      overrides.customSimR2 = cr2Param;
    }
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
  if (Number.isFinite(state.rOem)) {
    params.set('r', String(state.rOem));
  }
  if (Number.isFinite(state.bOem)) {
    params.set('b', String(state.bOem));
  }
  params.set('g', state.gainPct.toFixed(1));
  params.set('s', state.seriesKey);
  params.set('c', state.selectedConfigId);
  params.set('bp', state.betaPreset);
  if (state.betaPreset === 'custom') {
    params.set('bt', String(state.bTestCustom));
  }
  params.set('m', state.chartMode);
  if (state.tolerancePct > 0) {
    params.set('tol', String(state.tolerancePct));
  }
  if (state.customSimEnabled) {
    params.set('cs', '1');
    params.set('cm', state.customSimMode);
    params.set('cr1', String(state.customSimR1));
    if (state.customSimMode === 'replace_parallel' || state.customSimMode === 'replace_series') {
      params.set('cr2', String(state.customSimR2));
    }
  }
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

  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    safeTheme === 'light' ? '#f1f5f9' : '#0f172a'
  );

  const themeBtn = document.getElementById('btn_theme');
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', String(safeTheme === 'light'));
    setButtonLabel(themeBtn, t(lang, safeTheme === 'light' ? 'themeToDark' : 'themeToLight'));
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

  // Re-translate any active multimeter R25 feedback message
  renderDeriveFeedback(locale);

  // Sync derive button label (always 2-pt ambient + 0°C)
  const btnDerive = document.getElementById('btn_derive');
  if (btnDerive) {
    btnDerive.textContent = t(locale, 'deriveBtn');
  }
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
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = t(lang, 'presetPlaceholder');

    const groups = OEM_PRESET_GROUPS.map((group) => {
      const optgroup = document.createElement('optgroup');
      optgroup.label = getPresetGroupLabel(lang, group.id);
      const groupItems = OEM_PRESETS.filter((item) => item.group === group.id);
      for (const item of groupItems) {
        const opt = document.createElement('option');
        opt.value = item.id;
        opt.textContent = getPresetLabel(lang, item.id);
        optgroup.appendChild(opt);
      }
      return optgroup;
    });
    presetSelect.replaceChildren(placeholder, ...groups);
    if (prev && OEM_PRESETS.some((item) => item.id === prev)) {
      presetSelect.value = prev;
    } else {
      presetSelect.value = '';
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
 * Enables the 2-point multimeter calibration inputs only when the 'custom' preset is active.
 * Keeps the 0°C ice-bath info button interactive at all times.
 * @param {typeof DEFAULT_STATE} state
 */
export function syncDeriveSectionState(state) {
  const isCustom = state.presetId === 'custom';
  const sectionEl = document.getElementById('derive_section');
  const hintEl = document.getElementById('derive_disabled_hint');

  if (sectionEl) {
    sectionEl.classList.toggle('is-disabled', !isCustom);
  }
  for (const id of ['meas_r', 'meas_t', 'meas_r2', 'meas_t2', 'btn_derive']) {
    const ctrl = document.getElementById(id);
    if (ctrl) {
      ctrl.disabled = !isCustom;
    }
  }
  if (hintEl) {
    hintEl.hidden = isCustom;
  }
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
  const gainNumEl = document.getElementById('gain_num');
  const seriesEl = document.getElementById('series_select');
  const betaPresetEl = document.getElementById('b_test_preset');
  const betaCustomEl = document.getElementById('b_test_custom');
  const betaCustomWrap = document.getElementById('b_test_custom_wrap');
  const tolEl = document.getElementById('tol_select');
  const customSimToggle = document.getElementById('custom_sim_toggle');
  const customSimFields = document.getElementById('custom_sim_fields');
  const customSimMode = document.getElementById('custom_sim_mode');
  const customSimR1 = document.getElementById('custom_sim_r1');
  const customSimR2 = document.getElementById('custom_sim_r2');
  const customSimR2Wrap = document.getElementById('custom_sim_r2_wrap');
  const btnDerive = document.getElementById('btn_derive');
  const measT2El = document.getElementById('meas_t2');

  if (presetEl) presetEl.value = state.presetId ?? '';
  if (rOemEl && document.activeElement !== rOemEl) {
    rOemEl.value = Number.isFinite(state.rOem) ? String(state.rOem) : '';
  }
  if (bOemEl && document.activeElement !== bOemEl) {
    bOemEl.value = Number.isFinite(state.bOem) ? String(state.bOem) : '';
  }
  if (measT2El) measT2El.value = '0';
  if (gainEl) gainEl.value = String(state.gainPct);
  if (gainNumEl && document.activeElement !== gainNumEl) gainNumEl.value = state.gainPct.toFixed(1);
  if (seriesEl) seriesEl.value = state.seriesKey;
  if (betaPresetEl) betaPresetEl.value = state.betaPreset;
  if (betaCustomEl && document.activeElement !== betaCustomEl) betaCustomEl.value = String(state.bTestCustom);
  if (betaCustomWrap) betaCustomWrap.hidden = state.betaPreset !== 'custom';
  if (tolEl) tolEl.value = String(state.tolerancePct ?? 0);

  if (customSimToggle) customSimToggle.checked = Boolean(state.customSimEnabled);
  if (customSimFields) customSimFields.hidden = !state.customSimEnabled;
  if (customSimMode) customSimMode.value = state.customSimMode;
  if (customSimR1 && document.activeElement !== customSimR1) customSimR1.value = String(state.customSimR1);
  if (customSimR2 && document.activeElement !== customSimR2) customSimR2.value = String(state.customSimR2);
  if (customSimR2Wrap) {
    customSimR2Wrap.hidden = state.customSimMode === 'replace_single';
  }
  if (btnDerive) {
    btnDerive.textContent = t(normalizeLang(state.lang), 'deriveBtn');
  }

  syncDeriveSectionState(state);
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

  activeSelectConfigHandler = onSelectConfig;

  const canUpdateInPlace =
    tbody.children.length === configs.length &&
    configs.every((cfg, idx) => tbody.children[idx]?.dataset?.configId === cfg.id);

  if (canUpdateInPlace) {
    configs.forEach((cfg, idx) => {
      const tr = tbody.children[idx];
      const isSelected = cfg.id === selectedConfigId;
      tr.className = isSelected ? 'config-row is-selected' : 'config-row';

      const radio = tr.querySelector('input[type="radio"]');
      if (radio) {
        radio.checked = isSelected;
        radio.setAttribute('aria-label', t(lang, 'selectConfigAria', { title: getConfigTitle(lang, cfg.id) }));
      }

      const titleEl = tr.querySelector('.js-title');
      if (titleEl) titleEl.textContent = getConfigTitle(lang, cfg.id);

      const badgeEl = tr.querySelector('.js-badge');
      if (badgeEl) {
        badgeEl.className = `js-badge ${severityBadgeClass(cfg.severity)}`;
        badgeEl.textContent = getConfigComponentLabel(lang, cfg);
      }

      const eqEl = tr.querySelector('.js-eq');
      if (eqEl) eqEl.textContent = `${formatResistance(cfg.eqR25, 2)} kΩ`;

      const errEl = tr.querySelector('.js-err');
      if (errEl) errEl.textContent = `${formatSigned(cfg.errPct, 2)}%`;

      const gainEl = tr.querySelector('.js-gain');
      if (gainEl) gainEl.textContent = `${formatSigned(cfg.actualGainPct, 2)}%`;
    });
    return;
  }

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
    radio.addEventListener('change', () => activeSelectConfigHandler?.(cfg.id));
    tdRadio.appendChild(radio);

    // Title column
    const tdTitle = document.createElement('td');
    const titleStrong = document.createElement('strong');
    titleStrong.className = 'js-title';
    titleStrong.textContent = getConfigTitle(lang, cfg.id);
    tdTitle.appendChild(titleStrong);

    // Components column
    const tdComp = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `js-badge ${severityBadgeClass(cfg.severity)}`;
    badge.textContent = getConfigComponentLabel(lang, cfg);
    tdComp.appendChild(badge);

    // Equivalent R25 column
    const tdEq = document.createElement('td');
    const eqStrong = document.createElement('strong');
    eqStrong.className = 'js-eq';
    eqStrong.textContent = `${formatResistance(cfg.eqR25, 2)} kΩ`;
    tdEq.appendChild(eqStrong);

    // Error vs Target column
    const tdErr = document.createElement('td');
    tdErr.className = 'js-err';
    tdErr.textContent = `${formatSigned(cfg.errPct, 2)}%`;

    // Actual Fuel Gain column
    const tdGain = document.createElement('td');
    const gainStrong = document.createElement('strong');
    gainStrong.className = 'js-gain';
    gainStrong.textContent = `${formatSigned(cfg.actualGainPct, 2)}%`;
    tdGain.appendChild(gainStrong);

    tr.append(tdRadio, tdTitle, tdComp, tdEq, tdErr, tdGain);

    tr.addEventListener('click', (evt) => {
      if (evt.target !== radio) {
        activeSelectConfigHandler?.(cfg.id);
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
function buildTestColumns(lang, config, tolPct = 0) {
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

  if (Number.isFinite(tolPct) && tolPct > 0) {
    baseCols.push({
      key: 'tolRange',
      label: t(lang, 'thTolRange', { tol: tolPct }),
      format: (row) =>
        Number.isFinite(row.rMin) && Number.isFinite(row.rMax)
          ? `${formatResistance(row.rMin, 2)}–${formatResistance(row.rMax, 2)}`
          : '—',
    });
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
 *   lang: string,
 *   tolPct?: number
 * }} params
 */
function renderTestTable({ rows, config, lang, tolPct = 0 }) {
  const thead = document.getElementById('test_thead');
  const tbody = document.getElementById('test_tbody');
  const badgeEl = document.getElementById('active_config_badge');
  if (!thead || !tbody) return;

  if (badgeEl) {
    const shortName = getConfigShortTitle(lang, config.id);
    const compLabel = getConfigComponentLabel(lang, config);
    badgeEl.textContent = `${t(lang, 'activeConfigPrefix')} ${shortName} (${compLabel})`;
  }

  const columns = buildTestColumns(lang, config, tolPct);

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

  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  // Update enrichment readout, numeric readout & level buttons even before a sensor is selected
  const gainEl = document.getElementById('gain');
  if (gainEl && document.activeElement !== gainEl && Number.isFinite(state.gainPct)) {
    gainEl.value = String(state.gainPct);
  }
  const gainNumEl = document.getElementById('gain_num');
  if (gainNumEl && document.activeElement !== gainNumEl && Number.isFinite(state.gainPct)) {
    gainNumEl.value = state.gainPct.toFixed(1);
  }
  const gainLbl = document.getElementById('gain_lbl');
  if (gainLbl && Number.isFinite(state.gainPct)) {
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
    if (btn && Number.isFinite(state.gainPct)) {
      const active = Math.abs(state.gainPct - level.gain) < 0.15;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }
  for (const mark of document.querySelectorAll('.detent-mark')) {
    const val = Number.parseFloat(mark.getAttribute('data-gain') ?? '');
    mark.classList.toggle('is-active', Number.isFinite(val) && Number.isFinite(state.gainPct) && Math.abs(state.gainPct - val) < 0.15);
  }

  const promptEl = document.getElementById('select_sensor_prompt');
  const resultsEl = document.getElementById('advanced_results');

  // Empty sensor state (no preselection on first load or cleared Custom fields)
  const sensorMissing = !Number.isFinite(state.rOem) && !Number.isFinite(state.bOem);
  if (sensorMissing) {
    renderValidationErrors(locale, []);
    syncDeriveSectionState(state);
    if (promptEl) promptEl.hidden = false;
    if (resultsEl) resultsEl.hidden = true;
    document.body.classList.add('is-awaiting-sensor');
    setTxt('kpi_r_target', '—');
    setTxt('kpi_b_target', '—');
    setTxt('kpi_dt', '—');
    setTxt('kpi_afr', '—');
    setTxt('sticky_comp_val', '—');
    setTxt('sticky_beta_val', '—');
    renderSafetyWarnings(locale, []);
    lastRenderSnapshot = null;
    return;
  }

  // Validate primary inputs (and custom Beta if active)
  const bTestCheck = state.betaPreset === 'custom' ? state.bTestCustom : null;
  const validation = validateCalculatorInputs({
    rOem: state.rOem,
    bOem: state.bOem,
    gainPct: state.gainPct,
    bTest: bTestCheck,
  });

  renderValidationErrors(locale, validation.errors);
  syncDeriveSectionState(state);
  if (!validation.valid) {
    if (promptEl) promptEl.hidden = true;
    if (resultsEl) resultsEl.hidden = true;
    document.body.classList.add('is-awaiting-sensor');
    return;
  }

  if (promptEl) promptEl.hidden = true;
  if (resultsEl) resultsEl.hidden = false;
  document.body.classList.remove('is-awaiting-sensor');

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
    seriesValues: seriesEntry.values,
  });

  // Optional owned-parts custom simulator row
  const customFeedbackEl = document.getElementById('custom_sim_feedback');
  if (state.customSimEnabled) {
    try {
      const customCfg = buildCustomConfig({
        mode: state.customSimMode,
        r1: state.customSimR1,
        r2: state.customSimR2,
        rOem: state.rOem,
        bOem: state.bOem,
        rTarget: target.rTarget,
      });
      configs.push(customCfg);
      if (customFeedbackEl) {
        customFeedbackEl.textContent = '';
        customFeedbackEl.hidden = true;
      }
    } catch {
      if (customFeedbackEl) {
        customFeedbackEl.textContent = t(locale, 'customSimInvalid');
        customFeedbackEl.hidden = false;
      }
    }
  } else if (customFeedbackEl) {
    customFeedbackEl.textContent = '';
    customFeedbackEl.hidden = true;
  }

  const activeConfig = configs.find((cfg) => cfg.id === state.selectedConfigId) ?? configs[0];
  state.selectedConfigId = activeConfig.id;

  const bTest = resolveBTest(state, target.bIdeal);
  const tolPct = Number.isFinite(state.tolerancePct) ? state.tolerancePct : 0;
  const testRows = generateTestTable({
    config: activeConfig,
    rOem: state.rOem,
    bOem: state.bOem,
    bTest,
    tolPct,
  });
  const drift = computeThermalDrift(testRows);

  // Render non-blocking safety warnings
  renderSafetyWarnings(locale, evaluateSafetyWarnings({ gainPct: state.gainPct, testRows }));

  // Update KPIs
  setTxt('kpi_r_target', `${target.rTarget.toFixed(2)} kΩ`);
  setTxt('kpi_b_target', `${target.bIdeal} K`);
  setTxt('kpi_dt', `${target.deltaTC.toFixed(1)} °C`);
  setTxt('kpi_afr', `${target.afr.toFixed(2)} : 1`);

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
      tolPct,
    });
  }

  // Render Section 5 table
  renderTestTable({
    rows: testRows,
    config: activeConfig,
    lang: locale,
    tolPct,
  });

  // Update catalog badge in simulation bar
  const catalogBadgeEl = document.getElementById('active_catalog_badge');
  if (catalogBadgeEl) {
    const catShortMap = { e6: 'E6', commercial: 'Commercial', e12: 'E12', e24: 'E24' };
    const catShort = catShortMap[seriesEntry.id] ?? seriesEntry.id.toUpperCase();
    catalogBadgeEl.textContent = `${t(locale, 'catalogBadgePrefix')} ${catShort}`;
  }

  // Update active detent tick highlight on slider
  for (const mark of document.querySelectorAll('.detent-mark')) {
    const val = Number.parseFloat(mark.getAttribute('data-gain') ?? '');
    mark.classList.toggle('is-active', Number.isFinite(val) && Math.abs(state.gainPct - val) < 0.15);
  }

  // Update mobile sticky summary bar
  setTxt('sticky_comp_val', getConfigComponentLabel(locale, activeConfig));
  setTxt('sticky_beta_val', `B=${bTest}K`);
  const stickyErrEl = document.getElementById('sticky_err_badge');
  if (stickyErrEl) {
    stickyErrEl.className = severityBadgeClass(activeConfig.severity);
    stickyErrEl.textContent = `${formatSigned(activeConfig.errPct, 2)}%`;
  }

  // Update print-only A4 summary header
  setTxt('print_oem_val', `${state.rOem.toFixed(2)} kΩ / B=${state.bOem} K (${getPresetShortName(locale, state.presetId)})`);
  setTxt('print_target_val', `+${target.gainPct.toFixed(1)}% (R25 ${target.rTarget.toFixed(2)} kΩ, AFR ${target.afr.toFixed(2)}:1)`);
  setTxt('print_setup_val', `${getConfigShortTitle(locale, activeConfig.id)} — ${getConfigComponentLabel(locale, activeConfig)}`);
  setTxt('print_beta_val', `${bTest} K${tolPct > 0 ? ` (±${tolPct}%)` : ''}`);

  lastRenderSnapshot = {
    state: { ...state },
    target,
    activeConfig,
    bTest,
    testRows,
  };
}

/**
 * Renders non-blocking safety warnings in Card 2.
 * @param {string} lang
 * @param {Array<{ code: string, gainPct?: number, tempC?: number, tEcuC?: number }>} warnings
 */
function renderSafetyWarnings(lang, warnings) {
  const box = document.getElementById('safety_warnings');
  const list = document.getElementById('safety_warnings_list');
  if (!box || !list) return;

  if (warnings.length === 0) {
    box.hidden = true;
    list.replaceChildren();
    return;
  }

  const items = warnings.map((w) => {
    const li = document.createElement('li');
    if (w.code === 'high_enrichment') {
      li.textContent = t(lang, 'warnHighEnrichment', { gain: w.gainPct.toFixed(1) });
    } else if (w.code === 'low_ecu_temp') {
      li.textContent = t(lang, 'warnLowEcuTemp', {
        temp: w.tempC,
        ecu: w.tEcuC.toFixed(1),
      });
    }
    return li;
  });

  list.replaceChildren(...items);
  box.hidden = false;
}

/**
 * Renders the current R25 derivation feedback message in the active locale.
 * @param {string} lang
 */
export function renderDeriveFeedback(lang) {
  const feedbackEl = document.getElementById('derive_feedback');
  if (!feedbackEl) return;

  if (!deriveFeedbackState) {
    feedbackEl.textContent = '';
    feedbackEl.className = 'derive-feedback';
    return;
  }

  const locale = normalizeLang(lang);
  let text = '';
  if (deriveFeedbackState.key === 'deriveSuccess') {
    text = t(locale, 'deriveSuccess', {
      r25: deriveFeedbackState.r25 ?? '',
      preset: getPresetShortName(locale, deriveFeedbackState.presetId ?? 'custom'),
    });
  } else if (deriveFeedbackState.key === 'derive2ptSuccess') {
    text = t(locale, 'derive2ptSuccess', {
      r25: deriveFeedbackState.r25 ?? '',
      beta: deriveFeedbackState.beta ?? '',
      preset: getPresetShortName(locale, deriveFeedbackState.presetId ?? 'custom'),
    });
  } else if (deriveFeedbackState.key === 'derive2ptError') {
    text = t(locale, 'derive2ptError', {
      bMin: INPUT_LIMITS.bOemMin,
      bMax: INPUT_LIMITS.bOemMax,
    });
  } else if (deriveFeedbackState.key === 'deriveRangeError') {
    text = t(locale, 'deriveRangeError', {
      rMin: INPUT_LIMITS.measRMin,
      rMax: INPUT_LIMITS.measRMax,
      tMin: INPUT_LIMITS.measTMin,
      tMax: INPUT_LIMITS.measTMax,
      bMin: INPUT_LIMITS.bOemMin,
      bMax: INPUT_LIMITS.bOemMax,
    });
  } else {
    text = t(locale, deriveFeedbackState.key);
  }

  feedbackEl.textContent = text;
  feedbackEl.className = `derive-feedback is-${deriveFeedbackState.kind}`;
}

/**
 * Clears any displayed multimeter R25 derivation feedback.
 */
export function clearDeriveFeedback() {
  deriveFeedbackState = null;
  renderDeriveFeedback('en');
}

/**
 * Handles deriving OEM R25 and Beta using 2-point multimeter calibration:
 * Reading 1 at ambient temperature, Reading 2 at fixed 0°C ice-water reference.
 * @param {typeof DEFAULT_STATE} state
 * @param {() => void} onUpdated
 */
export function handleDeriveOem(state, onUpdated) {
  const locale = normalizeLang(state.lang);
  const measREl = document.getElementById('meas_r');
  const measTEl = document.getElementById('meas_t');
  const measR2El = document.getElementById('meas_r2');

  const rawR = measREl ? Number.parseFloat(measREl.value) : Number.NaN;
  const rawT = measTEl ? Number.parseFloat(measTEl.value) : Number.NaN;
  const rawR2 = measR2El ? Number.parseFloat(measR2El.value) : Number.NaN;
  const tIceC = 0.0;

  if (!Number.isFinite(rawR) || !Number.isFinite(rawT) || !Number.isFinite(rawR2)) {
    deriveFeedbackState = { kind: 'error', key: 'derive2ptMissing' };
    renderDeriveFeedback(locale);
    return;
  }

  try {
    const { r25, beta } = deriveOemFromTwoPoints(rawR, rawT, rawR2, tIceC);
    const roundedR = Number(r25.toFixed(2));
    state.rOem = roundedR;
    state.bOem = beta;
    state.presetId = findMatchingPreset(state.rOem, state.bOem);

    const rOemEl = document.getElementById('r_oem');
    const bOemEl = document.getElementById('b_oem');
    const presetEl = document.getElementById('preset');
    if (rOemEl) rOemEl.value = roundedR.toFixed(2);
    if (bOemEl) bOemEl.value = String(beta);
    if (presetEl) presetEl.value = state.presetId;

    deriveFeedbackState = {
      kind: 'success',
      key: 'derive2ptSuccess',
      r25: roundedR.toFixed(2),
      beta: String(beta),
      presetId: state.presetId,
    };
    renderDeriveFeedback(locale);
    onUpdated();
  } catch {
    deriveFeedbackState = { kind: 'error', key: 'derive2ptError' };
    renderDeriveFeedback(locale);
  }
}

/**
 * Escapes a value according to RFC-4180 CSV rules for the chosen delimiter.
 * @param {string|number} val
 * @param {string} sep
 * @returns {string}
 */
function csvCell(val, sep) {
  const str = String(val);
  if (str.includes(sep) || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Exports the current multimeter test table as an Excel-friendly UTF-8 BOM CSV file.
 * Uses ';' in Italian locale (Excel IT default) and ',' in English.
 * @param {string} lang
 */
export function exportCurrentCsv(lang) {
  if (!lastRenderSnapshot) return;
  const locale = normalizeLang(lang);
  const sep = locale === 'it' ? ';' : ',';
  const { state, target, activeConfig, bTest, testRows } = lastRenderSnapshot;
  const tolPct = Number.isFinite(state.tolerancePct) ? state.tolerancePct : 0;
  const columns = buildTestColumns(locale, activeConfig, tolPct);

  const lines = [
    [t(locale, 'csvMetaSetup'), `${getConfigTitle(locale, activeConfig.id)} — ${getConfigComponentLabel(locale, activeConfig)}`].map((c) => csvCell(c, sep)).join(sep),
    [t(locale, 'csvMetaOem'), `${state.rOem.toFixed(2)} kOhm / B=${state.bOem} K`].map((c) => csvCell(c, sep)).join(sep),
    [t(locale, 'csvMetaTarget'), `+${target.gainPct.toFixed(1)}%`].map((c) => csvCell(c, sep)).join(sep),
    [t(locale, 'csvMetaBetaTest'), `${bTest} K`].map((c) => csvCell(c, sep)).join(sep),
    '',
    columns.map((col) => csvCell(col.label, sep)).join(sep),
    ...testRows.map((row) => columns.map((col) => csvCell(col.format(row), sep)).join(sep)),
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
 * Fallback clipboard copy via a hidden textarea for non-HTTPS LAN origins.
 * @param {string} text
 * @returns {boolean}
 */
function fallbackCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

/**
 * Copies arbitrary text to the clipboard using Clipboard API on HTTPS/localhost
 * and falling back to a hidden textarea for non-HTTPS LAN origins.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyTextWithFallback(text) {
  let copied = false;
  if (window.isSecureContext && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }
  if (!copied) {
    copied = fallbackCopyText(text);
  }
  return copied;
}

/**
 * Copies a shareable configuration URL to the clipboard with transient button feedback.
 * Uses native Clipboard API on HTTPS/localhost and falls back cleanly on LAN HTTP.
 * @param {typeof DEFAULT_STATE} state
 * @param {HTMLButtonElement} btnEl
 */
export async function copyShareLink(state, btnEl) {
  const locale = normalizeLang(state.lang);
  const url = buildShareUrl(state);

  try {
    window.history.replaceState(null, '', url);
  } catch {
    // Ignore history errors in restricted contexts.
  }

  const copied = await copyTextWithFallback(url);
  if (!copied) {
    btnEl?.focus();
  }

  if (!btnEl) return;

  if (shareResetTimer !== null) {
    window.clearTimeout(shareResetTimer);
  }

  setButtonLabel(btnEl, t(locale, copied ? 'shareCopied' : 'shareUrlUpdated'));
  btnEl.classList.toggle('is-copied', copied);

  shareResetTimer = window.setTimeout(() => {
    setButtonLabel(btnEl, t(normalizeLang(state.lang), 'shareSetup'));
    btnEl.classList.remove('is-copied');
    shareResetTimer = null;
  }, 2000);
}

/**
 * Copies the currently active NTC configuration component list from Section 3.
 * @param {string} lang
 * @param {HTMLButtonElement|null} btnEl
 */
export async function copyActiveParts(lang, btnEl) {
  if (!lastRenderSnapshot) return;
  const locale = normalizeLang(lang);
  const { state, activeConfig, bTest, target } = lastRenderSnapshot;
  const text = [
    `Super IAT Calculator (${state.rOem.toFixed(2)} kΩ / B=${state.bOem} K, +${target.gainPct.toFixed(1)}%)`,
    `${getConfigShortTitle(locale, activeConfig.id)}: ${getConfigComponentLabel(locale, activeConfig)}`,
    `R25=${formatResistance(activeConfig.eqR25, 2)} kΩ (${formatSigned(activeConfig.errPct, 2)}%), B=${bTest} K`,
  ].join('\n');

  const ok = await copyTextWithFallback(text);
  if (!btnEl) return;

  if (copyPartsResetTimer !== null) {
    window.clearTimeout(copyPartsResetTimer);
  }
  setButtonLabel(btnEl, t(locale, ok ? 'copyPartsCopied' : 'shareFailed'));
  btnEl.classList.toggle('is-copied', ok);
  copyPartsResetTimer = window.setTimeout(() => {
    setButtonLabel(btnEl, t(normalizeLang(lastRenderSnapshot?.state?.lang ?? locale), 'copyPartsBtn'));
    btnEl.classList.remove('is-copied');
    copyPartsResetTimer = null;
  }, 2000);
}

export function getLastSnapshot() {
  return lastRenderSnapshot;
}