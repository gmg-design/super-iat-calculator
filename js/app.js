/**
 * Application entry point: hydrates initial state, wires DOM events, and drives renders.
 */

import { DEFAULT_STATE, ENRICHMENT_LEVELS, INPUT_LIMITS, OEM_PRESETS } from './constants.js';
import { findMatchingPreset, snapGainToPreset } from './physics.js';
import {
  applyLanguage,
  applyTheme,
  clearDeriveFeedback,
  copyActiveParts,
  copyShareLink,
  exportCurrentCsv,
  getLastSnapshot,
  handleDeriveOem,
  loadStoredLang,
  loadStoredTheme,
  readStateFromUrl,
  renderApp,
  saveStoredLang,
  saveStoredTheme,
  syncControlsFromState,
  syncDeriveSectionState,
} from './ui.js';
import { detectBrowserLang, t } from './i18n.js';
import { createWizardController } from './wizard.js';

function init() {
  const { overrides, hasExplicitLang } = readStateFromUrl(window.location.search);
  const storedLang = loadStoredLang();
  const browserLang = detectBrowserLang(navigator.languages, navigator.language);
  const initialLang = hasExplicitLang ? overrides.lang : (storedLang ?? browserLang ?? DEFAULT_STATE.lang);

  const state = {
    ...DEFAULT_STATE,
    ...overrides,
    lang: initialLang,
  };

  if (Number.isFinite(state.rOem) && Number.isFinite(state.bOem)) {
    state.presetId = findMatchingPreset(state.rOem, state.bOem);
  } else {
    state.presetId = '';
  }

  const initialTheme = loadStoredTheme();
  document.documentElement.dataset.theme = initialTheme;
  applyLanguage(state.lang);
  syncControlsFromState(state);

  const refresh = () => {
    renderApp(state, {
      onSelectConfig: (configId) => {
        state.selectedConfigId = configId;
        refresh();
      },
    });
  };

  // Default landing view: Guided Wizard unless URL carries a shared calculator setup
  const hasSharedSetupParams = Object.keys(overrides).some((k) => k !== 'lang');
  let wizardOpen = !hasSharedSetupParams;
  const wizardPanel = document.getElementById('wizard_panel');
  const advancedView = document.getElementById('advanced_view');
  const validationAlert = document.getElementById('validation_alert');
  const modeBtnWizard = document.getElementById('mode_btn_wizard');
  const modeBtnAdvanced = document.getElementById('mode_btn_advanced');

  const syncWizardToggleButton = () => {
    if (modeBtnWizard) {
      modeBtnWizard.classList.toggle('is-active', wizardOpen);
      modeBtnWizard.setAttribute('aria-pressed', String(wizardOpen));
    }
    if (modeBtnAdvanced) {
      modeBtnAdvanced.classList.toggle('is-active', !wizardOpen);
      modeBtnAdvanced.setAttribute('aria-pressed', String(!wizardOpen));
    }
    document.body.classList.toggle('is-wizard-open', wizardOpen);
  };

  const setWizardOpen = (open, { syncState = false } = {}) => {
    wizardOpen = Boolean(open);
    if (wizardPanel) wizardPanel.hidden = !wizardOpen;
    if (advancedView) advancedView.hidden = wizardOpen;
    if (validationAlert && wizardOpen) validationAlert.hidden = true;
    syncWizardToggleButton();
    if (wizardOpen) {
      if (syncState) {
        wizard.syncFromAppState(state);
      }
      wizard.render();
    } else {
      syncControlsFromState(state);
      refresh();
    }
  };

  const wizard = createWizardController({
    container: wizardPanel ?? document.createElement('section'),
    getLang: () => state.lang,
    onUnknownSensor: () => {
      state.presetId = 'custom';
      state.rOem = null;
      state.bOem = null;
      clearDeriveFeedback();
      setWizardOpen(false);
      document.getElementById('meas_r')?.focus();
    },
    onOpenAdvanced: (payload) => {
      state.presetId = payload.presetId;
      state.rOem = payload.rOem;
      state.bOem = payload.bOem;
      state.gainPct = payload.gainPct;
      if (payload.seriesKey) {
        state.seriesKey = payload.seriesKey;
      }
      state.selectedConfigId = payload.selectedConfigId;
      state.betaPreset = payload.betaPreset;
      state.bTestCustom = payload.bTestCustom;
      state.customSimEnabled = Boolean(payload.customSimEnabled);
      if (payload.customSimEnabled) {
        state.customSimMode = payload.customSimMode ?? 'replace_parallel';
        state.customSimR1 = payload.customSimR1 ?? state.customSimR1;
        if (payload.customSimR2 !== null && payload.customSimR2 !== undefined) {
          state.customSimR2 = payload.customSimR2;
        }
      }
      clearDeriveFeedback();
      setWizardOpen(false);
    },
  });

  modeBtnWizard?.addEventListener('click', () => {
    if (!wizardOpen) {
      setWizardOpen(true, { syncState: true });
    }
  });
  modeBtnAdvanced?.addEventListener('click', () => {
    if (wizardOpen) {
      setWizardOpen(false);
    }
  });

  // Sticky mobile summary bar jump-to-table button
  const btnStickyTable = document.getElementById('btn_sticky_table');
  btnStickyTable?.addEventListener('click', () => {
    document.getElementById('sec5_card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Quick Copy Parts button in Section 3 toolbar
  const btnCopyParts = document.getElementById('btn_copy_parts');
  btnCopyParts?.addEventListener('click', () => {
    copyActiveParts(state.lang, btnCopyParts);
  });

  // Language switcher
  const btnEn = document.getElementById('lang_btn_en');
  const btnIt = document.getElementById('lang_btn_it');
  const switchLang = (nextLang) => {
    state.lang = nextLang;
    saveStoredLang(nextLang);
    const snap = getLastSnapshot();
    applyLanguage(nextLang, snap?.target?.bIdeal ?? null);
    syncControlsFromState(state);
    syncWizardToggleButton();
    if (wizardOpen) {
      wizard.render();
    }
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
  const measR2El = document.getElementById('meas_r2');

  presetEl?.addEventListener('change', () => {
    const selected = OEM_PRESETS.find((item) => item.id === presetEl.value);
    state.presetId = presetEl.value;
    clearDeriveFeedback();
    syncDeriveSectionState(state);
    if (selected && selected.rOem !== null && selected.bOem !== null) {
      state.rOem = selected.rOem;
      state.bOem = selected.bOem;
      if (rOemEl) rOemEl.value = String(selected.rOem);
      if (bOemEl) bOemEl.value = String(selected.bOem);
      refresh();
    } else if (presetEl.value === 'custom') {
      state.rOem = null;
      state.bOem = null;
      if (rOemEl) rOemEl.value = '';
      if (bOemEl) bOemEl.value = '';
      refresh();
      measREl?.focus();
    } else {
      state.rOem = null;
      state.bOem = null;
      if (rOemEl) rOemEl.value = '';
      if (bOemEl) bOemEl.value = '';
      refresh();
    }
  });

  const handleOemManualEdit = () => {
    const rawR = rOemEl ? rOemEl.value.trim() : '';
    const rawB = bOemEl ? bOemEl.value.trim() : '';
    const nextR = rawR === '' ? null : Number.parseFloat(rawR);
    const nextB = rawB === '' ? null : Number.parseFloat(rawB);
    state.rOem = nextR;
    state.bOem = nextB;
    if (Number.isFinite(nextR) && Number.isFinite(nextB)) {
      state.presetId = findMatchingPreset(nextR, nextB);
    } else if (rawR === '' && rawB === '') {
      state.presetId = state.presetId === 'custom' ? 'custom' : '';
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
  measR2El?.addEventListener('keydown', deriveOnEnter);

  // Section 2: Fuel enrichment slider (with preset detent snap), fine stepper & preset buttons
  const gainEl = document.getElementById('gain');
  const gainNumEl = document.getElementById('gain_num');
  const btnGainDec = document.getElementById('btn_gain_dec');
  const btnGainInc = document.getElementById('btn_gain_inc');

  let lastGainPointerType = 'mouse';
  let isKeyboardGainAdjust = false;
  let lastSnappedPresetId = null;

  gainEl?.addEventListener('pointerdown', (evt) => {
    lastGainPointerType = evt.pointerType || 'mouse';
  });
  gainEl?.addEventListener('keydown', () => {
    isKeyboardGainAdjust = true;
  });

  gainEl?.addEventListener('input', () => {
    const rawVal = Number.parseFloat(gainEl.value);
    if (isKeyboardGainAdjust) {
      isKeyboardGainAdjust = false;
      lastSnappedPresetId = null;
      state.gainPct = rawVal;
      if (gainNumEl && Number.isFinite(rawVal)) {
        gainNumEl.value = rawVal.toFixed(1);
      }
      refresh();
      return;
    }

    const isCoarse = lastGainPointerType === 'touch' || Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    const radius = isCoarse ? 0.25 : 0.15;
    const res = snapGainToPreset(rawVal, radius);

    if (res.snapped) {
      gainEl.value = String(res.value);
      if (res.presetId !== lastSnappedPresetId && isCoarse) {
        try {
          navigator.vibrate?.(10);
        } catch {
          // Ignore vibration errors in restricted browsers.
        }
      }
    }

    lastSnappedPresetId = res.snapped ? res.presetId : null;
    state.gainPct = res.value;
    if (gainNumEl) {
      gainNumEl.value = res.value.toFixed(1);
    }
    refresh();
  });

  const stepGainBy = (delta) => {
    lastSnappedPresetId = null;
    const current = Number.isFinite(state.gainPct) ? state.gainPct : DEFAULT_STATE.gainPct;
    const next = Math.min(
      INPUT_LIMITS.gainMax,
      Math.max(INPUT_LIMITS.gainMin, Number((current + delta).toFixed(1)))
    );
    state.gainPct = next;
    if (gainEl) gainEl.value = String(next);
    if (gainNumEl) gainNumEl.value = next.toFixed(1);
    refresh();
  };

  btnGainDec?.addEventListener('click', () => stepGainBy(-0.1));
  btnGainInc?.addEventListener('click', () => stepGainBy(0.1));

  gainNumEl?.addEventListener('input', () => {
    lastSnappedPresetId = null;
    const nextVal = Number.parseFloat(gainNumEl.value);
    state.gainPct = nextVal;
    if (gainEl && Number.isFinite(nextVal)) {
      const clamped = Math.min(INPUT_LIMITS.gainMax, Math.max(INPUT_LIMITS.gainMin, nextVal));
      gainEl.value = String(clamped);
    }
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
      lastSnappedPresetId = level.id;
      state.gainPct = level.gain;
      if (gainEl) gainEl.value = String(level.gain);
      if (gainNumEl) gainNumEl.value = level.gain.toFixed(1);
      refresh();
    });
  }

  // Reset setup to defaults (preserving active language and theme)
  const btnReset = document.getElementById('btn_reset');
  btnReset?.addEventListener('click', () => {
    const currentLang = state.lang;
    Object.assign(state, DEFAULT_STATE, { lang: currentLang });
    lastSnappedPresetId = null;
    if (measREl) measREl.value = '';
    if (measTEl) measTEl.value = '';
    if (measR2El) measR2El.value = '';
    clearDeriveFeedback();
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch {
      // Ignore history errors in restricted contexts.
    }
    syncControlsFromState(state);
    if (wizardOpen) {
      wizard.syncFromAppState(state);
      wizard.render();
    }
    refresh();
  });

  // Section 3: Resistor series catalog selector & owned-parts custom simulator
  const seriesEl = document.getElementById('series_select');
  seriesEl?.addEventListener('change', () => {
    state.seriesKey = seriesEl.value;
    refresh();
  });

  const customSimToggle = document.getElementById('custom_sim_toggle');
  const customSimFields = document.getElementById('custom_sim_fields');
  const customSimMode = document.getElementById('custom_sim_mode');
  const customSimR1 = document.getElementById('custom_sim_r1');
  const customSimR2 = document.getElementById('custom_sim_r2');
  const customSimR2Wrap = document.getElementById('custom_sim_r2_wrap');

  customSimToggle?.addEventListener('change', () => {
    state.customSimEnabled = customSimToggle.checked;
    if (customSimFields) {
      customSimFields.hidden = !state.customSimEnabled;
    }
    if (state.customSimEnabled) {
      state.selectedConfigId = 'custom_sim';
    } else if (state.selectedConfigId === 'custom_sim') {
      state.selectedConfigId = 'replace_par_1';
    }
    refresh();
  });

  customSimMode?.addEventListener('change', () => {
    state.customSimMode = customSimMode.value;
    if (customSimR2Wrap) {
      customSimR2Wrap.hidden = state.customSimMode === 'replace_single';
    }
    state.selectedConfigId = 'custom_sim';
    refresh();
  });

  customSimR1?.addEventListener('input', () => {
    state.customSimR1 = Number.parseFloat(customSimR1.value);
    state.selectedConfigId = 'custom_sim';
    refresh();
  });

  customSimR2?.addEventListener('input', () => {
    state.customSimR2 = Number.parseFloat(customSimR2.value);
    state.selectedConfigId = 'custom_sim';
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

  const tolEl = document.getElementById('tol_select');
  tolEl?.addEventListener('change', () => {
    const parsedTol = Number.parseInt(tolEl.value, 10);
    state.tolerancePct = Number.isFinite(parsedTol) ? parsedTol : 0;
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

  // Accessible info popover toggles (works for both static Advanced & dynamic Wizard sections)
  const closeAllInfoPopovers = (exceptId = null) => {
    for (const pop of document.querySelectorAll('.info-popover')) {
      if (pop.id !== exceptId) {
        pop.hidden = true;
      }
    }
    for (const btn of document.querySelectorAll('[data-info-toggle]')) {
      const targetId = btn.getAttribute('data-info-toggle');
      const isOpen = targetId === exceptId && exceptId !== null;
      btn.setAttribute('aria-expanded', String(isOpen));
      btn.classList.toggle('is-open', isOpen);
    }
  };

  document.addEventListener('click', (evt) => {
    const targetEl = evt.target instanceof Element ? evt.target : null;
    const toggleBtn = targetEl?.closest?.('[data-info-toggle]');
    if (toggleBtn) {
      evt.stopPropagation();
      const tipId = toggleBtn.getAttribute('data-info-toggle');
      const pop = tipId ? document.getElementById(tipId) : null;
      if (!pop) return;
      const willOpen = pop.hidden;
      closeAllInfoPopovers(willOpen ? tipId : null);
      if (willOpen) {
        pop.hidden = false;
      }
      return;
    }
    if (!targetEl?.closest?.('.info-popover')) {
      closeAllInfoPopovers();
    }
  });

  // Cookie & Privacy Notice modal (EU / GDPR compliant technical disclosure)
  const privacyModal = document.getElementById('privacy_modal');
  const btnPrivacy = document.getElementById('btn_privacy');
  const btnPrivacyClose = document.getElementById('btn_privacy_close');
  const setPrivacyOpen = (open) => {
    if (!privacyModal) return;
    privacyModal.hidden = !open;
    if (open) {
      btnPrivacyClose?.focus();
    } else {
      btnPrivacy?.focus();
    }
  };
  btnPrivacy?.addEventListener('click', () => setPrivacyOpen(true));
  btnPrivacyClose?.addEventListener('click', () => setPrivacyOpen(false));
  privacyModal?.addEventListener('click', (evt) => {
    if (evt.target === privacyModal) {
      setPrivacyOpen(false);
    }
  });

  document.addEventListener('keydown', (evt) => {
    if (evt.key === 'Escape') {
      closeAllInfoPopovers();
      if (privacyModal && !privacyModal.hidden) {
        setPrivacyOpen(false);
      }
    }
  });

  refresh();
  setWizardOpen(wizardOpen, { syncState: wizardOpen });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}