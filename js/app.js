/**
 * Application entry point: hydrates initial state, wires DOM events, and drives renders.
 */

import { DEFAULT_STATE, ENRICHMENT_LEVELS, OEM_PRESETS } from './constants.js';
import { findMatchingPreset } from './physics.js';
import {
  applyLanguage,
  applyTheme,
  copyShareLink,
  exportCurrentCsv,
  getLastSnapshot,
  handleDeriveOem,
  loadStoredLang,
  loadStoredTheme,
  populateLocalizedSelects,
  readStateFromUrl,
  renderApp,
  saveStoredLang,
  saveStoredTheme,
  syncControlsFromState,
} from './ui.js';

function init() {
  const { overrides, hasExplicitLang } = readStateFromUrl(window.location.search);
  const storedLang = loadStoredLang();
  const initialLang = hasExplicitLang ? overrides.lang : (storedLang || DEFAULT_STATE.lang);

  const state = {
    ...DEFAULT_STATE,
    ...overrides,
    lang: initialLang,
  };

  state.presetId = findMatchingPreset(state.rOem, state.bOem);

  const initialTheme = loadStoredTheme();
  applyTheme(initialTheme, state.lang);
  populateLocalizedSelects(state.lang);
  syncControlsFromState(state);
  applyLanguage(state.lang);

  const refresh = () => {
    renderApp(state, {
      onSelectConfig: (configId) => {
        state.selectedConfigId = configId;
        refresh();
      },
    });
  };

  // Language switcher
  const btnEn = document.getElementById('lang_btn_en');
  const btnIt = document.getElementById('lang_btn_it');
  const switchLang = (nextLang) => {
    state.lang = nextLang;
    saveStoredLang(nextLang);
    const snap = getLastSnapshot();
    applyLanguage(nextLang, snap?.target?.bIdeal ?? null);
    syncControlsFromState(state);
    refresh();
  };
  btnEn?.addEventListener('click', () => switchLang('en'));
  btnIt?.addEventListener('click', () => switchLang('it'));

  // Theme toggle
  const btnTheme = document.getElementById('btn_theme');
  btnTheme?.addEventListener('click', () => {
    const nextTheme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    saveStoredTheme(nextTheme);
    applyTheme(nextTheme, state.lang);
  });

  // Share setup link
  const btnShare = document.getElementById('btn_share');
  btnShare?.addEventListener('click', () => {
    copyShareLink(state, btnShare);
  });

  // Section 1: OEM preset & inputs
  const presetEl = document.getElementById('preset');
  const rOemEl = document.getElementById('r_oem');
  const bOemEl = document.getElementById('b_oem');
  const deriveBtn = document.getElementById('btn_derive');
  const measREl = document.getElementById('meas_r');
  const measTEl = document.getElementById('meas_t');

  presetEl?.addEventListener('change', () => {
    const selected = OEM_PRESETS.find((item) => item.id === presetEl.value);
    state.presetId = presetEl.value;
    if (selected && selected.rOem !== null && selected.bOem !== null) {
      state.rOem = selected.rOem;
      state.bOem = selected.bOem;
      if (rOemEl) rOemEl.value = String(selected.rOem);
      if (bOemEl) bOemEl.value = String(selected.bOem);
      refresh();
    }
  });

  const handleOemManualEdit = () => {
    const nextR = rOemEl ? Number.parseFloat(rOemEl.value) : Number.NaN;
    const nextB = bOemEl ? Number.parseFloat(bOemEl.value) : Number.NaN;
    state.rOem = nextR;
    state.bOem = nextB;
    if (Number.isFinite(nextR) && Number.isFinite(nextB)) {
      state.presetId = findMatchingPreset(nextR, nextB);
    } else {
      state.presetId = 'custom';
    }
    if (presetEl) presetEl.value = state.presetId;
    refresh();
  };

  rOemEl?.addEventListener('input', handleOemManualEdit);
  bOemEl?.addEventListener('input', handleOemManualEdit);

  deriveBtn?.addEventListener('click', () => handleDeriveOem(state, refresh));
  const deriveOnEnter = (evt) => {
    if (evt.key === 'Enter') {
      evt.preventDefault();
      handleDeriveOem(state, refresh);
    }
  };
  measREl?.addEventListener('keydown', deriveOnEnter);
  measTEl?.addEventListener('keydown', deriveOnEnter);

  // Section 2: Fuel enrichment slider & preset level buttons
  const gainEl = document.getElementById('gain');
  gainEl?.addEventListener('input', () => {
    state.gainPct = Number.parseFloat(gainEl.value);
    refresh();
  });

  const levelBtnMap = {
    base: 'btn_base',
    medium: 'btn_medium',
    balanced: 'btn_balanced',
    power: 'btn_power',
  };
  for (const level of ENRICHMENT_LEVELS) {
    const btn = document.getElementById(levelBtnMap[level.id]);
    btn?.addEventListener('click', () => {
      state.gainPct = level.gain;
      if (gainEl) gainEl.value = String(level.gain);
      refresh();
    });
  }

  // Section 3: Resistor series catalog selector
  const seriesEl = document.getElementById('series_select');
  seriesEl?.addEventListener('change', () => {
    state.seriesKey = seriesEl.value;
    refresh();
  });

  // Section 4: Chart mode toggle
  const chartBtnEnrich = document.getElementById('chart_btn_enrichment');
  const chartBtnResist = document.getElementById('chart_btn_resistance');
  chartBtnEnrich?.addEventListener('click', () => {
    state.chartMode = 'enrichment';
    refresh();
  });
  chartBtnResist?.addEventListener('click', () => {
    state.chartMode = 'resistance';
    refresh();
  });

  // Section 5: Beta selector, custom Beta input, CSV export, print
  const betaPresetEl = document.getElementById('b_test_preset');
  const betaCustomEl = document.getElementById('b_test_custom');
  const betaCustomWrap = document.getElementById('b_test_custom_wrap');

  betaPresetEl?.addEventListener('change', () => {
    state.betaPreset = betaPresetEl.value;
    if (betaCustomWrap) {
      betaCustomWrap.hidden = state.betaPreset !== 'custom';
    }
    refresh();
  });

  betaCustomEl?.addEventListener('input', () => {
    state.bTestCustom = Number.parseFloat(betaCustomEl.value);
    refresh();
  });

  const btnExportCsv = document.getElementById('btn_export_csv');
  btnExportCsv?.addEventListener('click', () => {
    exportCurrentCsv(state.lang);
  });

  const btnPrint = document.getElementById('btn_print');
  btnPrint?.addEventListener('click', () => {
    window.print();
  });

  refresh();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
