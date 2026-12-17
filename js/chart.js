/**
 * Interactive zero-dependency SVG chart for thermal behavior (0°C to 40°C).
 * Built using safe DOM/SVG node APIs with CSS variable theming.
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
 * Renders the thermal curve chart inside containerEl.
 * @param {HTMLElement} containerEl
 * @param {{
 *   rows: Array<{ tempC: number, rOem: number, rTotal: number, tEcuC: number, enrichmentPct: number }>,
 *   targetGainPct: number,
 *   config: { id: string, mode: string, r1: number, r2: number|null },
 *   bTest: number,
 *   viewMode: 'enrichment'|'resistance',
 *   lang: string
 * }} params
 */
export function renderCurveChart(containerEl, { rows, targetGainPct, config, bTest, viewMode, lang }) {
  if (!containerEl || !Array.isArray(rows) || rows.length === 0) {
    return;
  }

  const width = 760;
  const height = 270;
  const padLeft = 66;
  const padRight = 24;
  const padTop = 36;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xMin = rows[0].tempC;
  const xMax = rows[rows.length - 1].tempC;
  const xSpan = Math.max(1, xMax - xMin);

  let yMin;
  let yMax;
  if (viewMode === 'resistance') {
    const allR = rows.flatMap((row) => [row.rTotal, row.rOem]);
    yMin = 0;
    yMax = niceCeil(Math.max(...allR) * 1.08);
  } else {
    const allPct = rows.map((row) => row.enrichmentPct);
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
    y: height - 6,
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

    renderLegend(svg, {
      width,
      padRight,
      items: [
        { label: t(lang, 'chartLegendModR'), lineClass: 'chart-line-primary' },
        { label: t(lang, 'chartLegendOemR'), lineClass: 'chart-line-secondary' },
      ],
    });
  } else {
    const yTarget = yFor(targetGainPct);

    // Subtle shaded band beneath primary curve
    const baseLineY = (height - padBottom).toFixed(1);
    const polyPts = [
      `${xFor(rows[0].tempC).toFixed(1)},${baseLineY}`,
      ...rows.map((row) => `${xFor(row.tempC).toFixed(1)},${yFor(row.enrichmentPct).toFixed(1)}`),
      `${xFor(rows[rows.length - 1].tempC).toFixed(1)},${baseLineY}`,
    ].join(' ');
    svg.appendChild(svgEl('polygon', {
      points: polyPts,
      class: 'chart-area-primary',
    }));

    // Target flat line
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

    renderLegend(svg, {
      width,
      padRight,
      items: [
        { label: t(lang, 'chartLegendActual'), lineClass: 'chart-line-primary' },
        { label: t(lang, 'chartLegendTarget', { target: targetGainPct.toFixed(1) }), lineClass: 'chart-line-target' },
      ],
    });
  }

  containerEl.replaceChildren(svg);
}

/**
 * Draws a compact inline SVG legend above the top-right corner of the plot area.
 * @param {SVGElement} svg
 * @param {{ width: number, padRight: number, items: Array<{ label: string, lineClass: string }> }} opts
 */
function renderLegend(svg, { width, padRight, items }) {
  let cursorX = width - padRight;
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    const approxWidth = Math.max(84, item.label.length * 6.8 + 26);
    const startX = cursorX - approxWidth;

    svg.appendChild(svgEl('line', {
      x1: startX.toFixed(1),
      y1: 15,
      x2: (startX + 18).toFixed(1),
      y2: 15,
      class: item.lineClass,
    }));

    const text = svgEl('text', {
      x: (startX + 24).toFixed(1),
      y: 19,
      class: 'chart-legend-text',
    });
    text.textContent = item.label;
    svg.appendChild(text);

    cursorX = startX - 16;
  }
}
