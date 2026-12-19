/**
 * 3-step touch-friendly Guided Wizard UI for Super IAT Calculator.
 * Zero innerHTML, zero external dependencies, full EN/IT & Dark/Light theme support.
 */

import {
  ENRICHMENT_LEVELS,
  OEM_PRESET_GROUPS,
  OEM_PRESETS,
  SERIES_CATALOG,
} from './constants.js';
import {
  getLevelText,
  getPresetGroupLabel,
  getPresetShortName,
  normalizeLang,
  t,
} from './i18n.js';
import {
  buildSimpleRecommendation,
  formatResistance,
  formatSigned,
} from './physics.js';
import { copyTextWithFallback, createUiIcon } from './ui.js';

const TOTAL_STEPS = 3;

/**
 * Helper to create an element with optional className and textContent.
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '') node.textContent = text;
  return node;
}

/**
 * Returns a localized availability description for a commercial Beta tier.
 * @param {string} lang
 * @param {string} availability
 * @returns {string}
 */
function getAvailabilityText(lang, availability) {
  if (availability === 'easy') return t(lang, 'wizBetaAvailEasy');
  if (availability === 'specialty') return t(lang, 'wizBetaAvailSpecialty');
  return t(lang, 'wizBetaAvailCommon');
}

/**
 * Builds the plain-text shopping list summary for clipboard sharing.
 * @param {string} lang
 * @param {string} presetId
 * @param {ReturnType<typeof buildSimpleRecommendation>} rec
 * @returns {string}
 */
function buildShoppingListText(lang, presetId, rec) {
  const locale = normalizeLang(lang);
  const modeLabel = rec.recommended.mode === 'replace_single'
    ? t(locale, 'wizBadgeSingle')
    : t(locale, 'wizBadgeParallel');
  const lines = [
    t(locale, 'wizCopyHeading'),
    `${t(locale, 'wizCopySensor')}: ${getPresetShortName(locale, presetId)} (${rec.target.rOem.toFixed(2)} kΩ / B=${rec.target.bOem} K)`,
    `${t(locale, 'wizCopyTarget')}: +${rec.target.gainPct.toFixed(1)}% (R25 ${rec.target.rTarget.toFixed(2)} kΩ)`,
    `${t(locale, 'wizCopyMode')}: ${modeLabel}`,
    `${t(locale, 'wizCopyParts')}: ${rec.recommended.componentLabel}`,
    `${t(locale, 'wizCopyErr')}: ${formatSigned(rec.recommended.errPct, 2)}% (gain ${formatSigned(rec.recommended.actualGainPct, 2)}%)`,
    `${t(locale, 'wizCopyBeta')}: B = ${rec.betaChoice.recommendedBeta} K`,
  ];

  if (!rec.betaChoice.isEasySame) {
    lines.push(`${t(locale, 'wizCopyEasyBeta')}: B = ${rec.betaChoice.easyBeta} K`);
  }

  lines.push(
    `${t(locale, 'wizCopyBench')}: 20°C = ${formatResistance(rec.recommendedBetaEval.bench20.rTotal, 2)} kΩ | 25°C = ${formatResistance(rec.recommendedBetaEval.bench25.rTotal, 2)} kΩ`
  );

  return lines.join('\n');
}

/**
 * Creates a small badge span matching precision severity.
 * @param {'ok'|'warn'|'high'} severity
 * @param {string} text
 * @returns {HTMLElement}
 */
function makeSeverityBadge(severity, text) {
  const cls = severity === 'ok'
    ? 'badge badge-green'
    : (severity === 'warn' ? 'badge badge-amber' : 'badge badge-red');
  return el('span', cls, text);
}

/**
 * Controller for the Guided Wizard view.
 * @param {{
 *   container: HTMLElement,
 *   onOpenAdvanced: (payload: {
 *     presetId: string,
 *     rOem: number,
 *     bOem: number,
 *     gainPct: number,
 *     seriesKey: string,
 *     selectedConfigId: string,
 *     betaPreset: string,
 *     bTestCustom: number,
 *     customSimEnabled: boolean,
 *     customSimMode?: string,
 *     customSimR1?: number,
 *     customSimR2?: number|null,
 *   }) => void,
 *   onUnknownSensor: () => void,
 *   getLang: () => string,
 * }} options
 */
export function createWizardController({
  container,
  onOpenAdvanced,
  onUnknownSensor,
  getLang,
}) {
  const wizState = {
    step: 1,
    presetId: '',
    gainPct: 7.2,
  };

  let copyResetTimer = null;

  function syncFromAppState(appState) {
    const isKnownPreset = OEM_PRESETS.some(
      (p) => p.id === appState.presetId && p.rOem !== null && p.bOem !== null
    );
    wizState.presetId = isKnownPreset ? appState.presetId : '';
    wizState.gainPct = Number.isFinite(appState.gainPct) ? appState.gainPct : 7.2;
    wizState.step = 1;
  }

  function getSelectedPreset() {
    return OEM_PRESETS.find((p) => p.id === wizState.presetId && p.rOem !== null) ?? null;
  }

  function renderStepper(lang) {
    const stepper = el('nav', 'wizard-stepper');
    stepper.setAttribute('aria-label', t(lang, 'wizStepLabel', { step: wizState.step, total: TOTAL_STEPS }));

    const labels = [
      t(lang, 'wizStep1Short'),
      t(lang, 'wizStep2Short'),
      t(lang, 'wizStep3Short'),
    ];

    labels.forEach((lbl, idx) => {
      const stepNum = idx + 1;
      const btn = el('button', 'wizard-step-pill');
      btn.type = 'button';
      if (stepNum === wizState.step) {
        btn.classList.add('is-current');
        btn.setAttribute('aria-current', 'step');
      } else if (stepNum < wizState.step) {
        btn.classList.add('is-done');
      }
      const numSpan = el('span', 'wizard-step-num');
      if (stepNum < wizState.step) {
        numSpan.appendChild(createUiIcon('check', 'ui-icon ui-icon-xs'));
      } else {
        numSpan.textContent = String(stepNum);
      }
      const txtSpan = el('span', 'wizard-step-txt', lbl);
      btn.append(numSpan, txtSpan);
      btn.addEventListener('click', () => {
        if (stepNum > 1 && !wizState.presetId) {
          return;
        }
        if (stepNum <= wizState.step || stepNum <= TOTAL_STEPS) {
          wizState.step = stepNum;
          render();
        }
      });
      stepper.appendChild(btn);
    });

    const counter = el(
      'div',
      'wizard-step-counter',
      t(lang, 'wizStepLabel', { step: wizState.step, total: TOTAL_STEPS })
    );

    const head = el('div', 'wizard-header-bar');
    head.append(stepper, counter);
    return head;
  }

  function renderFooterNav(lang, { showBack = true, showNext = true, nextLabel = null, nextDisabled = false } = {}) {
    const nav = el('div', 'wizard-nav');

    if (showBack) {
      const backBtn = el('button', 'btn-ghost btn-icon-label');
      backBtn.type = 'button';
      backBtn.append(createUiIcon('arrowLeft', 'ui-icon ui-icon-sm'), el('span', '', t(lang, 'wizBack')));
      backBtn.addEventListener('click', () => {
        wizState.step = Math.max(1, wizState.step - 1);
        render();
      });
      nav.appendChild(backBtn);
    } else {
      nav.appendChild(el('span'));
    }

    if (showNext) {
      const nextBtn = el('button', 'btn-primary btn-icon-label wizard-next-btn');
      nextBtn.type = 'button';
      nextBtn.disabled = Boolean(nextDisabled);
      nextBtn.append(el('span', '', nextLabel ?? t(lang, 'wizNext')), createUiIcon('arrowRight', 'ui-icon ui-icon-sm'));
      nextBtn.addEventListener('click', () => {
        if (nextBtn.disabled) return;
        wizState.step = Math.min(TOTAL_STEPS, wizState.step + 1);
        render();
      });
      nav.appendChild(nextBtn);
    }

    return nav;
  }

  function makeWizardHeading(lang, titleKey, ariaKey, tipKey, tipId) {
    const headWrap = el('div', 'section-head-row wizard-head-row');
    headWrap.appendChild(el('h2', 'wizard-title', t(lang, titleKey)));

    const btn = el('button', 'info-btn');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', tipId);
    btn.setAttribute('data-info-toggle', tipId);
    btn.setAttribute('aria-label', t(lang, ariaKey));
    btn.appendChild(createUiIcon('info', 'ui-icon ui-icon-sm'));
    headWrap.appendChild(btn);

    const tip = el('p', 'info-popover', t(lang, tipKey));
    tip.id = tipId;
    tip.setAttribute('role', 'region');
    tip.hidden = true;

    const holder = el('div', 'wizard-heading-group');
    holder.append(headWrap, tip);
    return holder;
  }

  function renderStep1(lang) {
    const wrap = el('div', 'wizard-body');
    wrap.append(
      makeWizardHeading(lang, 'wizStep1Title', 'infoAriaWiz1', 'infoTipWiz1', 'tip_wiz1'),
      el('p', 'wizard-subtitle', t(lang, 'wizStep1Sub'))
    );

    for (const group of OEM_PRESET_GROUPS) {
      const groupItems = OEM_PRESETS.filter((p) => p.group === group.id && p.rOem !== null);
      if (groupItems.length === 0) continue;

      const groupBlock = el('div', 'wizard-group');
      groupBlock.appendChild(el('h3', 'wizard-group-title', getPresetGroupLabel(lang, group.id)));

      const grid = el('div', 'wizard-choice-grid');
      for (const preset of groupItems) {
        const shortName = getPresetShortName(lang, preset.id);
        const hasOemCodes = Array.isArray(preset.oemCodes) && preset.oemCodes.length > 0;
        const itemWrap = el('div', 'wizard-choice-item');

        const card = el('button', 'wizard-choice-card');
        card.type = 'button';
        const isSelected = preset.id === wizState.presetId;
        if (isSelected) card.classList.add('is-selected');
        card.setAttribute('aria-pressed', String(isSelected));

        card.append(
          el('span', 'wizard-choice-title', shortName),
          el('span', 'wizard-choice-meta', `${preset.rOem} kΩ  ·  B = ${preset.bOem} K`)
        );

        card.addEventListener('click', () => {
          wizState.presetId = preset.id;
          wizState.step = 2;
          render();
        });
        itemWrap.appendChild(card);

        if (hasOemCodes) {
          const tipId = `oem_tip_${preset.id}`;
          const oemBtn = el('button', 'oem-codes-btn');
          oemBtn.type = 'button';
          oemBtn.setAttribute('aria-expanded', 'false');
          oemBtn.setAttribute('aria-controls', tipId);
          oemBtn.setAttribute('data-info-toggle', tipId);
          oemBtn.setAttribute('aria-label', t(lang, 'wizOemBtnAria', { name: shortName }));
          oemBtn.setAttribute('title', t(lang, 'wizOemTipTitle'));
          oemBtn.append(
            createUiIcon('barcode', 'ui-icon ui-icon-xs'),
            el('span', '', t(lang, 'wizOemBtnLabel'))
          );
          oemBtn.addEventListener('click', () => {
            wizState.presetId = preset.id;
            for (const btnCard of wrap.querySelectorAll('.wizard-choice-item .wizard-choice-card')) {
              const selected = btnCard === card;
              btnCard.classList.toggle('is-selected', selected);
              btnCard.setAttribute('aria-pressed', String(selected));
            }
            const hint = wrap.querySelector('.wizard-select-hint');
            if (hint) {
              hint.hidden = true;
            }
            const nextBtn = wrap.querySelector('.wizard-next-btn');
            if (nextBtn) {
              nextBtn.disabled = false;
            }
          });
          itemWrap.appendChild(oemBtn);

          const pop = el('div', 'info-popover oem-codes-popover');
          pop.id = tipId;
          pop.setAttribute('role', 'region');
          pop.hidden = true;

          const popTitle = el('div', 'oem-codes-title');
          popTitle.append(
            createUiIcon('barcode', 'ui-icon ui-icon-xs'),
            el('span', '', t(lang, 'wizOemTipTitle'))
          );

          const list = el('ul', 'oem-codes-list');
          for (const code of preset.oemCodes) {
            const li = el('li', '');
            li.appendChild(el('code', 'oem-code-chip', code));
            list.appendChild(li);
          }

          pop.append(popTitle, list, el('p', 'oem-codes-note', t(lang, 'wizOemTipNote')));
          itemWrap.appendChild(pop);
        }

        grid.appendChild(itemWrap);
      }

      groupBlock.appendChild(grid);
      wrap.appendChild(groupBlock);
    }

    // Shortcut card for unknown sensor -> Advanced mode Custom + calibration unlocked
    const unknownBtn = el('button', 'wizard-choice-card wizard-unknown-card');
    unknownBtn.type = 'button';
    unknownBtn.append(
      el('span', 'wizard-choice-title', t(lang, 'wizUnknownTitle')),
      el('span', 'wizard-choice-meta', t(lang, 'wizUnknownDesc'))
    );
    unknownBtn.addEventListener('click', () => {
      onUnknownSensor();
    });
    wrap.appendChild(unknownBtn);

    if (!wizState.presetId) {
      wrap.appendChild(el('p', 'wizard-select-hint', t(lang, 'wizStep1SelectHint')));
    }

    wrap.appendChild(renderFooterNav(lang, { showBack: false, showNext: true, nextDisabled: !wizState.presetId }));
    return wrap;
  }

  function renderStep2(lang) {
    const wrap = el('div', 'wizard-body');
    wrap.append(
      makeWizardHeading(lang, 'wizStep2Title', 'infoAriaWiz2', 'infoTipWiz2', 'tip_wiz2'),
      el('p', 'wizard-subtitle', t(lang, 'wizStep2Sub'))
    );

    const grid = el('div', 'wizard-choice-grid wizard-level-grid');
    for (const level of ENRICHMENT_LEVELS) {
      const txt = getLevelText(lang, level.id);
      const card = el('button', 'wizard-choice-card wizard-level-card');
      card.type = 'button';
      const isSelected = Math.abs(wizState.gainPct - level.gain) < 0.15;
      if (isSelected) card.classList.add('is-selected');
      card.setAttribute('aria-pressed', String(isSelected));

      card.append(
        el('span', 'wizard-level-name', txt.name),
        el('span', 'wizard-level-pct', `+${level.gain.toFixed(1)}%`),
        el('span', 'wizard-choice-meta', txt.desc)
      );

      card.addEventListener('click', () => {
        if (Math.abs(wizState.gainPct - level.gain) < 0.15) {
          wizState.gainPct = level.gain;
          wizState.step = 3;
          render();
          return;
        }
        wizState.gainPct = level.gain;
        for (const btnCard of grid.querySelectorAll('.wizard-level-card')) {
          const selected = btnCard === card;
          btnCard.classList.toggle('is-selected', selected);
          btnCard.setAttribute('aria-pressed', String(selected));
        }
      });
      grid.appendChild(card);
    }

    wrap.appendChild(grid);
    wrap.appendChild(renderFooterNav(lang, { showBack: true, showNext: true }));
    return wrap;
  }

  function renderResult(lang) {
    const preset = getSelectedPreset();
    if (!preset) {
      wizState.step = 1;
      return renderStep1(lang);
    }
    const seriesEntry = SERIES_CATALOG.e6;
    const rec = buildSimpleRecommendation({
      rOem: preset.rOem,
      bOem: preset.bOem,
      gainPct: wizState.gainPct,
      seriesValues: seriesEntry.values,
      preference: 'simplest',
    });

    const wrap = el('div', 'wizard-body');
    wrap.append(
      makeWizardHeading(lang, 'wizResultTitle', 'infoAriaWiz3', 'infoTipWiz3', 'tip_wiz3'),
      el('p', 'wizard-subtitle', t(lang, 'wizResultSub'))
    );

    // Context summary pill row
    const contextBar = el('div', 'wizard-summary-pills');
    contextBar.append(
      el('span', 'drift-pill', `${getPresetShortName(lang, preset.id)} (${preset.rOem} kΩ / B=${preset.bOem} K)`),
      el('span', 'active-config-pill', `+${rec.target.gainPct.toFixed(1)}%  →  R25 ${rec.target.rTarget.toFixed(2)} kΩ`)
    );
    wrap.appendChild(contextBar);

    // Hero recommendation card
    const hero = el('div', 'wizard-result-hero');
    const heroTop = el('div', 'wizard-result-top');
    const modeText = rec.recommended.mode === 'replace_single'
      ? t(lang, 'wizBadgeSingle')
      : t(lang, 'wizBadgeParallel');
    heroTop.append(
      el('span', 'active-config-pill', modeText),
      makeSeverityBadge(rec.recommended.severity, `${formatSigned(rec.recommended.errPct, 2)}%`)
    );

    const heroParts = el('div', 'wizard-hero-parts');
    heroParts.append(
      el('span', 'wizard-hero-label', t(lang, 'wizBuyLabel')),
      el('strong', 'wizard-hero-value', rec.recommended.componentLabel)
    );

    const metricsGrid = el('div', 'wizard-metrics-grid');
    const addMetric = (label, val) => {
      const box = el('div', 'kpi');
      box.append(el('div', 'val', val), el('div', 'lbl', label));
      metricsGrid.appendChild(box);
    };
    addMetric(t(lang, 'wizEqLabel'), `${formatResistance(rec.recommended.eqR25, 2)} kΩ`);
    addMetric(t(lang, 'wizErrLabel'), `${formatSigned(rec.recommended.errPct, 2)}%`);
    addMetric(t(lang, 'wizGainLabel'), `${formatSigned(rec.recommended.actualGainPct, 2)}%`);

    hero.append(heroTop, heroParts, metricsGrid);
    wrap.appendChild(hero);

    // Transparent note when balanced pair filter or safety fallback applied (only when showing parallel)
    if (rec.recommended.mode === 'replace_parallel') {
      if (rec.usedBalancedFilter) {
        const note = el(
          'p',
          'wizard-note is-info',
          t(lang, 'wizBalancedNote', {
            rec: rec.recommended.componentLabel,
            raw: rec.rawBestParOption.componentLabel,
            recErr: formatSigned(rec.recommended.errPct, 2),
            rawErr: formatSigned(rec.rawBestParOption.errPct, 2),
          })
        );
        wrap.appendChild(note);
      } else if (rec.usedUnbalancedFallback) {
        const note = el(
          'p',
          'wizard-note is-warn',
          t(lang, 'wizFallbackNote', {
            rec: rec.recommended.componentLabel,
            rawErr: formatSigned(rec.rawBestParOption.errPct, 2),
          })
        );
        wrap.appendChild(note);
      }
    }

    // Beta recommendation comparison
    const betaSection = el('div', 'wizard-result-block');
    const betaHeader = el('div', 'wizard-block-head');
    betaHeader.append(
      el('h3', 'wizard-block-title', t(lang, 'wizBetaTitle')),
      el('span', 'drift-pill', `${t(lang, 'wizBetaIdealLbl')} ${rec.target.bIdeal} K`)
    );
    betaSection.appendChild(betaHeader);

    const betaGrid = el('div', 'wizard-beta-grid');
    const makeBetaCard = (badgeText, badgeClass, evalData, availText) => {
      const card = el('div', 'wizard-beta-card');
      const head = el('div', 'wizard-beta-card-head');
      head.append(
        el('strong', 'wizard-beta-val', `B = ${evalData.beta} K`),
        el('span', `badge ${badgeClass}`, badgeText)
      );
      card.append(
        head,
        el('p', 'wizard-beta-avail', availText),
        el(
          'p',
          'wizard-beta-stat',
          `${t(lang, 'wizBetaRangeLbl')} ${formatSigned(evalData.drift.minPct, 1)}% … ${formatSigned(evalData.drift.maxPct, 1)}%`
        ),
        el(
          'p',
          'wizard-beta-stat',
          `${t(lang, 'wizBetaDriftLbl')} ${evalData.drift.driftPct.toFixed(2)}%`
        )
      );
      return card;
    };

    betaGrid.appendChild(
      makeBetaCard(
        t(lang, 'wizBetaRecBadge'),
        'badge-green',
        rec.recommendedBetaEval,
        getAvailabilityText(lang, rec.betaChoice.recommendedAvailability)
      )
    );
    if (!rec.betaChoice.isEasySame) {
      betaGrid.appendChild(
        makeBetaCard(
          t(lang, 'wizBetaEasyBadge'),
          'badge-amber',
          rec.easyBetaEval,
          getAvailabilityText(lang, 'easy')
        )
      );
    }
    betaSection.appendChild(betaGrid);
    if (rec.betaChoice.isEasySame) {
      betaSection.appendChild(
        el('p', 'wizard-inline-note', t(lang, 'wizBetaSameNote', { beta: rec.betaChoice.recommendedBeta }))
      );
    }
    wrap.appendChild(betaSection);

    // Quick multimeter check (20°C and 25°C)
    const benchSection = el('div', 'wizard-result-block');
    benchSection.appendChild(
      el('h3', 'wizard-block-title', t(lang, 'wizBenchTitle', { beta: rec.betaChoice.recommendedBeta }))
    );
    const benchGrid = el('div', 'wizard-bench-grid');
    const makeBenchCard = (title, row) => {
      const box = el('div', 'wizard-bench-card');
      box.append(
        el('span', 'wizard-bench-temp', title),
        el('strong', 'wizard-bench-r', `${formatResistance(row.rTotal, 2)} kΩ`),
        el(
          'span',
          'wizard-bench-sub',
          `${t(lang, 'wizBenchOem')} ${formatResistance(row.rOem, 2)} kΩ  ·  ${t(lang, 'wizBenchEcu')} ${row.tEcuC.toFixed(1)}°C`
        )
      );
      return box;
    };
    benchGrid.append(
      makeBenchCard(t(lang, 'wizBench20'), rec.recommendedBetaEval.bench20),
      makeBenchCard(t(lang, 'wizBench25'), rec.recommendedBetaEval.bench25)
    );
    benchSection.appendChild(benchGrid);
    wrap.appendChild(benchSection);

    // Alternative option strip
    const altBox = el('div', 'wizard-alt-strip');
    const altTitle = el('span', 'wizard-alt-label', t(lang, 'wizAltHeading'));
    const altVal = el(
      'strong',
      '',
      `${rec.alternative.componentLabel} (${formatSigned(rec.alternative.errPct, 2)}%)`
    );
    altBox.append(altTitle, altVal, el('span', 'wizard-alt-hint', t(lang, 'wizUseAltHint')));
    wrap.appendChild(altBox);

    // Safety warnings if any
    if (rec.warnings.length > 0) {
      const warnBox = el('div', 'safety-banner');
      const ul = el('ul');
      for (const w of rec.warnings) {
        if (w.code === 'high_enrichment') {
          ul.appendChild(el('li', '', t(lang, 'warnHighEnrichment', { gain: w.gainPct.toFixed(1) })));
        } else if (w.code === 'low_ecu_temp') {
          ul.appendChild(
            el('li', '', t(lang, 'warnLowEcuTemp', { temp: w.tempC, ecu: w.tEcuC.toFixed(1) }))
          );
        }
      }
      warnBox.appendChild(ul);
      wrap.appendChild(warnBox);
    }

    // Final action bar
    const actions = el('div', 'wizard-final-actions');

    const openAdvBtn = el('button', 'btn-primary', t(lang, 'wizOpenAdvanced'));
    openAdvBtn.type = 'button';
    openAdvBtn.addEventListener('click', () => {
      const betaVal = rec.betaChoice.recommendedBeta;
      const knownBetaIds = new Set(['4250', '4100', '3977', '3950', '3900']);
      const betaPreset = knownBetaIds.has(String(betaVal)) ? String(betaVal) : 'custom';

      const payload = {
        presetId: preset.id,
        rOem: preset.rOem,
        bOem: preset.bOem,
        gainPct: wizState.gainPct,
        seriesKey: 'e6',
        selectedConfigId: rec.advancedConfigId,
        betaPreset,
        bTestCustom: betaVal,
        customSimEnabled: rec.requiresCustomSim,
      };
      if (rec.requiresCustomSim) {
        payload.customSimMode = rec.recommended.mode;
        payload.customSimR1 = rec.recommended.r1;
        payload.customSimR2 = rec.recommended.r2;
      }
      onOpenAdvanced(payload);
    });

    const copyBtn = el('button', 'btn-ghost btn-icon-label');
    copyBtn.type = 'button';
    const copyLabel = el('span', '', t(lang, 'wizCopyList'));
    copyBtn.append(createUiIcon('copy', 'ui-icon ui-icon-sm'), copyLabel);
    copyBtn.addEventListener('click', async () => {
      const text = buildShoppingListText(lang, preset.id, rec);
      const ok = await copyTextWithFallback(text);
      if (copyResetTimer !== null) {
        window.clearTimeout(copyResetTimer);
      }
      copyLabel.textContent = t(getLang(), ok ? 'wizCopiedList' : 'shareFailed');
      copyBtn.classList.toggle('is-copied', ok);
      copyResetTimer = window.setTimeout(() => {
        copyLabel.textContent = t(getLang(), 'wizCopyList');
        copyBtn.classList.remove('is-copied');
        copyResetTimer = null;
      }, 2000);
    });

    const printBtn = el('button', 'btn-ghost btn-icon-label');
    printBtn.type = 'button';
    printBtn.append(createUiIcon('print', 'ui-icon ui-icon-sm'), el('span', '', t(lang, 'printBtn')));
    printBtn.addEventListener('click', () => {
      window.print();
    });

    const restartBtn = el('button', 'btn-ghost btn-icon-label');
    restartBtn.type = 'button';
    restartBtn.append(createUiIcon('restart', 'ui-icon ui-icon-sm'), el('span', '', t(lang, 'wizRestart')));
    restartBtn.addEventListener('click', () => {
      wizState.step = 1;
      render();
    });

    const backBtn = el('button', 'btn-ghost btn-icon-label');
    backBtn.type = 'button';
    backBtn.append(createUiIcon('arrowLeft', 'ui-icon ui-icon-sm'), el('span', '', t(lang, 'wizBack')));
    backBtn.addEventListener('click', () => {
      wizState.step = 2;
      render();
    });

    actions.append(openAdvBtn, copyBtn, printBtn, backBtn, restartBtn);
    wrap.appendChild(actions);

    return wrap;
  }

  function renderLegalNotice(lang) {
    const notice = el('aside', 'legal-notice');
    notice.setAttribute('role', 'note');

    const head = el('div', 'legal-notice-head');
    head.append(
      createUiIcon('alertTriangle', 'ui-icon ui-icon-sm'),
      el('strong', 'legal-notice-title', t(lang, 'legalNoticeTitle'))
    );

    const body = el('p', 'legal-notice-body', t(lang, 'legalNoticeBody'));
    notice.append(head, body);
    return notice;
  }

  function render() {
    const lang = normalizeLang(getLang());
    const fragment = document.createDocumentFragment();
    fragment.appendChild(renderStepper(lang));

    if (wizState.step === 1) {
      fragment.appendChild(renderStep1(lang));
    } else if (wizState.step === 2) {
      fragment.appendChild(renderStep2(lang));
    } else {
      fragment.appendChild(renderResult(lang));
    }

    fragment.appendChild(renderLegalNotice(lang));
    container.replaceChildren(fragment);
  }

  return {
    render,
    syncFromAppState,
    getStep: () => wizState.step,
  };
}
