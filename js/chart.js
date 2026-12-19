/**
 * Interactive zero-dependency SVG chart for thermal behavior (0°C to 40°C).
 * Supports mouse & touch crosshair scrubbing, HTML/CSS legend, and safe DOM/SVG APIs.
 */

import { t } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Creates an SVG element with attributes.
 * @param {string} tag
 * @param {Record<string, string|number>} [attrs]
 * @returns {SVGElement}
 */
function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    node.setAttribute(key, String(val));
  }
  return node;
}

/**
 * Rounds an upper chart bound up to a clean readable tick ceiling.
 * @param {number} maxVal
 * @returns {number}
 */
function niceCeil(maxVal) {
  if (!Number.isFinite(maxVal) || maxVal <= 0) {
    return 10;
  }
  const exp = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const frac = maxVal / exp;
  let nice;
  if (frac <= 1) nice = 1;
  else if (frac <= 1.2) nice = 1.2;
  else if (frac <= 1.5) nice = 1.5;
  else if (frac <= 2) nice = 2;
  else if (frac <= 2.5) nice = 2.5;
  else if (frac <= 3) nice = 3;
  else if (frac <= 4) nice = 4;
  else if (frac <= 5) nice = 5;
  else if (frac <= 6) nice = 6;
  else if (frac <= 8) nice = 8;
  else nice = 10;
  return nice * exp;
}

/**
 * Builds the HTML legend bar above the SVG plot.
 * @param {Array<{ label: string, swatchClass: string }>} items
 * @returns {HTMLDivElement}
 */
function buildHtmlLegend(items) {
  const legend = document.createElement('div');
  legend.className = 'chart-legend';
  for (const item of items) {
    const entry = document.createElement('span');
    entry.className = 'chart-legend-item';

    const swatch = document.createElement('span');
    swatch.className = `chart-swatch ${item.swatchClass}`;
    swatch.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.textContent = item.label;

    entry.append(swatch, text);
    legend.appendChild(entry);
  }
  return legend;
}

/**
 * Populates the floating tooltip using safe text nodes.
 * @param {HTMLDivElement} tooltipEl
 * @param {string} title
 * @param {Array<{ label: string, value: string, toneClass?: string }>} entries
 */
function populateTooltip(tooltipEl, title, entries) {
  const heading = document.createElement('div');
  heading.className = 'chart-tip-title';
  heading.textContent = title;

  const lines = entries.map((entry) => {
    const row = document.createElement('div');
    row.className = 'chart-tip-row';

    const lbl = document.createElement('span');
    lbl.className = 'chart-tip-lbl';
    lbl.textContent = entry.label;

    const val = document.createElement('strong');
    val.className = entry.toneClass ? `chart-tip-val ${entry.toneClass}` : 'chart-tip-val';
    val.textContent = entry.value;

    row.append(lbl, val);
    return row;
  });

  tooltipEl.replaceChildren(heading, ...lines);
}

/**
 * Renders the thermal curve chart inside containerEl.
 * @param {HTMLElement} containerEl
 * @param {{
 *   rows: Array<{ tempC: number, rOem: number, rTotal: number, tEcuC: number, deltaTC: number, enrichmentPct: number }>,
 *   targetGainPct: number,
 *   config: { id: string, mode: string, r1: number, r2: number|null },
 *   bTest: number,
 *   viewMode: 'enrichment'|'resistance',
 *   lang: string,
 *   tolPct?: number
 * }} params
 */
export function renderCurveChart(containerEl, { rows, targetGainPct, config, bTest, viewMode, lang, tolPct = 0 }) {
  if (!containerEl || !Array.isArray(rows) || rows.length === 0) {
    return;
  }

  const hasTolBand =
    Number.isFinite(tolPct) &&
    tolPct > 0 &&
    rows.every(
      (r) =>
        Number.isFinite(r.rMin) &&
        Number.isFinite(r.rMax) &&
        Number.isFinite(r.gainMinPct) &&
        Number.isFinite(r.gainMaxPct)
    );

  const width = 760;
  const height = 256;
  const padLeft = 66;
  const padRight = 24;
  const padTop = 18;
  const padBottom = 40;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xMin = rows[0].tempC;
  const xMax = rows[rows.length - 1].tempC;
  const xSpan = Math.max(1, xMax - xMin);

  let yMin;
  let yMax;
  if (viewMode === 'resistance') {
    const allR = rows.flatMap((row) => (hasTolBand ? [row.rTotal, row.rOem, row.rMax] : [row.rTotal, row.rOem]));
    yMin = 0;
    yMax = niceCeil(Math.max(...allR) * 1.08);
  } else {
    const allPct = rows.flatMap((row) => (hasTolBand ? [row.enrichmentPct, row.gainMinPct, row.gainMaxPct] : [row.enrichmentPct]));
    allPct.push(targetGainPct);
    const rawMin = Math.min(...allPct);
    const rawMax = Math.max(...allPct);
    const span = Math.max(0.8, rawMax - rawMin);
    yMin = Math.floor((rawMin - span * 0.25) * 2) / 2;
    yMax = Math.ceil((rawMax + span * 0.25) * 2) / 2;
    if (yMax - yMin < 1.0) {
      yMin -= 0.5;
      yMax += 0.5;
    }
  }

  const ySpan = Math.max(1e-6, yMax - yMin);
  const xFor = (tempC) => padLeft + ((tempC - xMin) / xSpan) * plotW;
  const yFor = (val) => padTop + (1 - (val - yMin) / ySpan) * plotH;

  const legendItems = viewMode === 'resistance'
    ? [
        { label: t(lang, 'chartLegendModR'), swatchClass: 'is-primary' },
        { label: t(lang, 'chartLegendOemR'), swatchClass: 'is-secondary' },
      ]
    : [
        { label: t(lang, 'chartLegendActual'), swatchClass: 'is-primary' },
        { label: t(lang, 'chartLegendTarget', { target: targetGainPct.toFixed(1) }), swatchClass: 'is-target' },
      ];
  if (hasTolBand) {
    legendItems.push({
      label: t(lang, 'chartLegendTol', { tol: tolPct }),
      swatchClass: 'is-band',
    });
  }
  const legendEl = buildHtmlLegend(legendItems);

  const stageEl = document.createElement('div');
  stageEl.className = 'chart-stage';

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'thermal-svg',
    role: 'img',
    'aria-labelledby': 'chart_svg_title chart_svg_desc',
  });

  const titleEl = svgEl('title', { id: 'chart_svg_title' });
  titleEl.textContent = viewMode === 'resistance'
    ? t(lang, 'chartTitleResist')
    : t(lang, 'chartTitleEnrich');
  svg.appendChild(titleEl);

  const descEl = svgEl('desc', { id: 'chart_svg_desc' });
  descEl.textContent = `${config.id} | B=${bTest}K | ${xMin}°C–${xMax}°C`;
  svg.appendChild(descEl);

  // Horizontal gridlines & Y-axis ticks
  const ySteps = 4;
  for (let i = 0; i <= ySteps; i += 1) {
    const val = yMin + (ySpan * i) / ySteps;
    const y = yFor(val);

    svg.appendChild(svgEl('line', {
      x1: padLeft,
      y1: y.toFixed(1),
      x2: width - padRight,
      y2: y.toFixed(1),
      class: 'chart-grid',
    }));

    const lbl = svgEl('text', {
      x: padLeft - 8,
      y: (y + 4).toFixed(1),
      'text-anchor': 'end',
      class: 'chart-tick',
    });
    lbl.textContent = viewMode === 'resistance'
      ? `${val >= 10 ? val.toFixed(0) : val.toFixed(1)} kΩ`
      : `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`;
    svg.appendChild(lbl);
  }

  // Vertical gridlines & X-axis ticks every 5 °C
  for (let tc = 0; tc <= 40; tc += 5) {
    if (tc < xMin || tc > xMax) continue;
    const x = xFor(tc);
    svg.appendChild(svgEl('line', {
      x1: x.toFixed(1),
      y1: padTop,
      x2: x.toFixed(1),
      y2: height - padBottom,
      class: 'chart-grid-v',
    }));

    const xLbl = svgEl('text', {
      x: x.toFixed(1),
      y: height - padBottom + 16,
      'text-anchor': 'middle',
      class: 'chart-tick',
    });
    xLbl.textContent = `${tc}°C`;
    svg.appendChild(xLbl);
  }

  // Axes baseline
  svg.appendChild(svgEl('line', {
    x1: padLeft,
    y1: padTop,
    x2: padLeft,
    y2: height - padBottom,
    class: 'chart-axis',
  }));
  svg.appendChild(svgEl('line', {
    x1: padLeft,
    y1: height - padBottom,
    x2: width - padRight,
    y2: height - padBottom,
    class: 'chart-axis',
  }));

  // Axis captions
  const xCaption = svgEl('text', {
    x: (padLeft + plotW / 2).toFixed(1),
    y: height - 5,
    'text-anchor': 'middle',
    class: 'chart-axis-label',
  });
  xCaption.textContent = t(lang, 'chartAxisTemp');
  svg.appendChild(xCaption);

  const yCaption = svgEl('text', {
    x: 16,
    y: (padTop + plotH / 2).toFixed(1),
    'text-anchor': 'middle',
    transform: `rotate(-90 16 ${(padTop + plotH / 2).toFixed(1)})`,
    class: 'chart-axis-label',
  });
  yCaption.textContent = viewMode === 'resistance'
    ? t(lang, 'chartAxisResist')
    : t(lang, 'chartAxisEnrich');
  svg.appendChild(yCaption);

  if (viewMode === 'resistance') {
    if (hasTolBand) {
      const upper = rows.map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.rMax).toFixed(1)}`);
      const lower = [...rows].reverse().map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.rMin).toFixed(1)}`);
      svg.appendChild(svgEl('polygon', {
        points: [...upper, ...lower].join(' '),
        class: 'chart-tol-band',
      }));
    }

    const oemPts = rows.map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.rOem).toFixed(1)}`).join(' ');
    const modPts = rows.map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.rTotal).toFixed(1)}`).join(' ');

    svg.appendChild(svgEl('polyline', {
      points: oemPts,
      fill: 'none',
      class: 'chart-line-secondary',
    }));
    svg.appendChild(svgEl('polyline', {
      points: modPts,
      fill: 'none',
      class: 'chart-line-primary',
    }));

    for (const row of rows) {
      if (row.tempC % 5 !== 0) continue;
      const cx = xFor(row.tempC).toFixed(1);
      const cyOem = yFor(row.rOem).toFixed(1);
      const cyMod = yFor(row.rTotal).toFixed(1);

      const oemDot = svgEl('circle', { cx, cy: cyOem, r: 2.8, class: 'chart-dot-secondary' });
      const oemTip = svgEl('title');
      oemTip.textContent = t(lang, 'chartTooltipResist', {
        temp: row.tempC,
        rtot: row.rTotal.toFixed(2),
        roem: row.rOem.toFixed(2),
      });
      oemDot.appendChild(oemTip);
      svg.appendChild(oemDot);

      const modDot = svgEl('circle', { cx, cy: cyMod, r: 3.8, class: 'chart-dot-primary' });
      const modTip = svgEl('title');
      modTip.textContent = t(lang, 'chartTooltipResist', {
        temp: row.tempC,
        rtot: row.rTotal.toFixed(2),
        roem: row.rOem.toFixed(2),
      });
      modDot.appendChild(modTip);
      svg.appendChild(modDot);
    }
  } else {
    const yTarget = yFor(targetGainPct);

    const baseLineY = (height - padBottom).toFixed(1);
    if (hasTolBand) {
      const upper = rows.map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.gainMaxPct).toFixed(1)}`);
      const lower = [...rows].reverse().map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.gainMinPct).toFixed(1)}`);
      svg.appendChild(svgEl('polygon', {
        points: [...upper, ...lower].join(' '),
        class: 'chart-tol-band',
      }));
    } else {
      const polyPts = [
        `${xFor(rows[0].tempC).toFixed(1)},${baseLineY}`,
        ...rows.map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.enrichmentPct).toFixed(1)}`),
        `${xFor(rows[rows.length - 1].tempC).toFixed(1)},${baseLineY}`,
      ].join(' ');
      svg.appendChild(svgEl('polygon', {
        points: polyPts,
        class: 'chart-area-primary',
      }));
    }

    svg.appendChild(svgEl('line', {
      x1: padLeft,
      y1: yTarget.toFixed(1),
      x2: width - padRight,
      y2: yTarget.toFixed(1),
      class: 'chart-line-target',
    }));

    const actualPts = rows.map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.enrichmentPct).toFixed(1)}`).join(' ');
    svg.appendChild(svgEl('polyline', {
      points: actualPts,
      fill: 'none',
      class: 'chart-line-primary',
    }));

    for (const row of rows) {
      if (row.tempC % 5 !== 0) continue;
      const cx = xFor(row.tempC).toFixed(1);
      const cy = yFor(row.enrichmentPct).toFixed(1);
      const dot = svgEl('circle', { cx, cy, r: 3.8, class: 'chart-dot-primary' });
      const tip = svgEl('title');
      tip.textContent = t(lang, 'chartTooltipEnrich', {
        temp: row.tempC,
        gain: `${row.enrichmentPct >= 0 ? '+' : ''}${row.enrichmentPct.toFixed(2)}%`,
        ecu: row.tEcuC.toFixed(1),
        rtot: row.rTotal.toFixed(2),
      });
      dot.appendChild(tip);
      svg.appendChild(dot);
    }
  }

  // Interactive crosshair, active focus markers, and touch/mouse overlay
  const crosshair = svgEl('line', {
    x1: padLeft,
    y1: padTop,
    x2: padLeft,
    y2: height - padBottom,
    class: 'chart-crosshair',
    hidden: '',
  });
  const focusDotPrimary = svgEl('circle', {
    cx: padLeft,
    cy: padTop,
    r: 5.5,
    class: 'chart-focus-dot',
    hidden: '',
  });
  const focusDotSecondary = svgEl('circle', {
    cx: padLeft,
    cy: padTop,
    r: 4.5,
    class: 'chart-focus-dot-secondary',
    hidden: '',
  });

  const overlay = svgEl('rect', {
    x: padLeft,
    y: padTop,
    width: plotW,
    height: plotH,
    fill: 'transparent',
    class: 'chart-overlay',
  });

  svg.append(crosshair, focusDotSecondary, focusDotPrimary, overlay);

  const tooltipEl = document.createElement('div');
  tooltipEl.className = 'chart-tooltip';
  tooltipEl.hidden = true;

  const hideFocus = () => {
    crosshair.setAttribute('hidden', '');
    focusDotPrimary.setAttribute('hidden', '');
    focusDotSecondary.setAttribute('hidden', '');
    tooltipEl.hidden = true;
  };

  const showFocusAtClientX = (clientX) => {
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;

    const svgX = ((clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(padLeft, Math.min(width - padRight, svgX));
    const targetTemp = xMin + ((clampedX - padLeft) / plotW) * xSpan;

    let nearest = rows[0];
    let minDiff = Math.abs(rows[0].tempC - targetTemp);
    for (let i = 1; i < rows.length; i += 1) {
      const diff = Math.abs(rows[i].tempC - targetTemp);
      if (diff < minDiff) {
        minDiff = diff;
        nearest = rows[i];
      }
    }

    const x = xFor(nearest.tempC);
    const yPrimary = viewMode === 'resistance' ? yFor(nearest.rTotal) : yFor(nearest.enrichmentPct);

    crosshair.setAttribute('x1', x.toFixed(1));
    crosshair.setAttribute('x2', x.toFixed(1));
    crosshair.removeAttribute('hidden');

    focusDotPrimary.setAttribute('cx', x.toFixed(1));
    focusDotPrimary.setAttribute('cy', yPrimary.toFixed(1));
    focusDotPrimary.removeAttribute('hidden');

    if (viewMode === 'resistance') {
      const ySec = yFor(nearest.rOem);
      focusDotSecondary.setAttribute('cx', x.toFixed(1));
      focusDotSecondary.setAttribute('cy', ySec.toFixed(1));
      focusDotSecondary.removeAttribute('hidden');

      const tipRows = [
        { label: t(lang, 'chartTipModR'), value: `${nearest.rTotal.toFixed(2)} kΩ`, toneClass: 'is-accent' },
      ];
      if (hasTolBand) {
        tipRows.push({
          label: `±${tolPct}%`,
          value: `${nearest.rMin.toFixed(2)}–${nearest.rMax.toFixed(2)} kΩ`,
        });
      }
      tipRows.push(
        { label: t(lang, 'chartTipOemR'), value: `${nearest.rOem.toFixed(2)} kΩ` },
        { label: t(lang, 'chartTipEcu'), value: `${nearest.tEcuC.toFixed(1)} °C` },
        {
          label: t(lang, 'chartTipGain'),
          value: `${nearest.enrichmentPct >= 0 ? '+' : ''}${nearest.enrichmentPct.toFixed(2)}%`,
          toneClass: 'is-green',
        }
      );
      populateTooltip(tooltipEl, `${nearest.tempC} °C`, tipRows);
    } else {
      focusDotSecondary.setAttribute('hidden', '');

      const tipRows = [
        {
          label: t(lang, 'chartTipGain'),
          value: `${nearest.enrichmentPct >= 0 ? '+' : ''}${nearest.enrichmentPct.toFixed(2)}%`,
          toneClass: 'is-accent',
        },
      ];
      if (hasTolBand) {
        tipRows.push({
          label: `±${tolPct}%`,
          value: `${nearest.gainMinPct >= 0 ? '+' : ''}${nearest.gainMinPct.toFixed(2)}…${nearest.gainMaxPct >= 0 ? '+' : ''}${nearest.gainMaxPct.toFixed(2)}%`,
        });
      }
      tipRows.push(
        { label: t(lang, 'chartTipTarget'), value: `+${targetGainPct.toFixed(1)}%`, toneClass: 'is-orange' },
        {
          label: t(lang, 'chartTipEcu'),
          value: `${nearest.tEcuC.toFixed(1)} °C (${nearest.deltaTC >= 0 ? '+' : ''}${nearest.deltaTC.toFixed(1)}°C)`,
        },
        { label: t(lang, 'chartTipModR'), value: `${nearest.rTotal.toFixed(2)} kΩ` }
      );
      populateTooltip(tooltipEl, `${nearest.tempC} °C`, tipRows);
    }

    const leftPct = (x / width) * 100;
    const yClamped = Math.max(padTop + 16, Math.min(height - padBottom - 20, yPrimary));
    const topPct = (yClamped / height) * 100;

    if (x > padLeft + plotW * 0.58) {
      tooltipEl.style.left = '';
      tooltipEl.style.right = `${(100 - leftPct + 2.2).toFixed(1)}%`;
    } else {
      tooltipEl.style.right = '';
      tooltipEl.style.left = `${(leftPct + 2.2).toFixed(1)}%`;
    }
    tooltipEl.style.top = `${Math.max(4, Math.min(54, topPct - 14)).toFixed(1)}%`;
    tooltipEl.hidden = false;
  };

  overlay.addEventListener('pointerdown', (evt) => {
    showFocusAtClientX(evt.clientX);
  });
  overlay.addEventListener('pointermove', (evt) => {
    showFocusAtClientX(evt.clientX);
  });
  overlay.addEventListener('pointerleave', (evt) => {
    if (evt.pointerType === 'mouse') {
      hideFocus();
    }
  });

  stageEl.append(svg, tooltipEl);
  containerEl.replaceChildren(legendEl, stageEl);
}
