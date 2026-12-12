// Crea y actualiza instancias de Chart.js (build UMD global) y su tabla alternativa.
// Cada vista describe una gráfica con build(result, params, t) →
//   { datasets: [{ label, data: [{x, y}], color, dash, stepped, width, points, labels }], x: {...}, y: {...} }
import { fmt } from '../lib/format.js';

const COLOR_VARS = {
  accent: '--color-accent', orange: '--color-accent-2', teal: '--color-series-3', purple: '--color-series-4',
  ref: '--color-ref', ok: '--color-ok', warn: '--color-warn', danger: '--color-danger', ink: '--color-ink',
  muted: '--color-muted', line: '--color-line', grid: '--color-line-soft',
};
export const DASH = { solid: [], ref: [6, 5], long: [12, 4], dot: [2, 3], dashdot: [12, 4, 2, 4] };

let palette = null;
function colors() {
  if (palette) return palette;
  const cs = getComputedStyle(document.documentElement);
  palette = {};
  for (const [k, v] of Object.entries(COLOR_VARS)) palette[k] = cs.getPropertyValue(v).trim() || '#333';
  return palette;
}

// Etiquetas de texto junto a puntos marcados (Q*, Qc, equilibrio).
const markLabels = {
  id: 'markLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart; const c = colors();
    chart.data.datasets.forEach((ds, i) => {
      if (!ds.labels || chart.getDatasetMeta(i).hidden) return;
      chart.getDatasetMeta(i).data.forEach((pt, k) => {
        const text = ds.labels[k]; if (!text) return;
        ctx.save();
        ctx.font = '500 12px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillStyle = c.ink; ctx.textBaseline = 'bottom';
        const w = ctx.measureText(text).width;
        const below = ds.labelPos === 'below';
        const x = Math.min(Math.max(pt.x + 6, chart.chartArea.left), chart.chartArea.right - w);
        const y = below ? Math.min(pt.y + 22, chart.chartArea.bottom - 2) : Math.max(pt.y - 6, chart.chartArea.top + 14);
        ctx.fillText(text, x, y);
        ctx.restore();
      });
    });
  },
};

function mapDataset(ds) {
  const c = colors();
  const color = c[ds.color] || ds.color || c.accent;
  const isPoints = ds.points === true;
  return {
    label: ds.label,
    data: ds.data,
    borderColor: color,
    backgroundColor: color,
    borderWidth: ds.width ?? (ds.color === 'ref' ? 1.5 : 2.25),
    borderDash: DASH[ds.dash] || ds.dash || [],
    stepped: ds.stepped ? 'before' : false,
    pointRadius: isPoints ? 5 : 0,
    pointHoverRadius: isPoints ? 6 : 3,
    pointBorderColor: '#fff',
    pointBorderWidth: isPoints ? 2 : 0,
    showLine: !isPoints,
    tension: 0,
    spanGaps: false,
    labels: ds.labels,
    labelPos: ds.labelPos,
    hiddenInLegend: ds.hideLegend,
    order: ds.order ?? 0,
  };
}

/** Paso "bonito" (1, 2, 5 × 10^k) para un rango dado. */
export function niceStep(range, n = 5) {
  const raw = range / Math.max(1, n); const p = Math.pow(10, Math.floor(Math.log10(raw))); const f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}

function axis(spec = {}, c, nice = false) {
  let { min, max } = spec;
  if (nice && Number.isFinite(min) && Number.isFinite(max) && max > min) {
    const st = niceStep(max - min, 5);
    min = Math.floor(min / st + 1e-9) * st; max = Math.ceil(max / st - 1e-9) * st;
  }
  return {
    type: spec.type || 'linear',
    min, max,
    title: { display: !!spec.title, text: spec.title, color: c.muted, font: { size: 12, weight: '500' } },
    grid: { color: c.grid, drawTicks: false },
    border: { color: c.line },
    ticks: {
      color: c.muted, padding: 6, maxTicksLimit: spec.ticks || 7,
      font: { family: '"IBM Plex Mono", ui-monospace, monospace', size: 11 },
      callback: spec.format || (v => fmt(v, Math.abs(v) < 10 && v % 1 !== 0 ? 1 : 0)),
    },
  };
}

export function createChart(canvas, spec) {
  const c = colors();
  const Chart = window.Chart;
  if (!Chart) return null;
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
  return new Chart(canvas, {
    type: 'line',
    data: { datasets: spec.datasets.map(mapDataset) },
    options: {
      animation: false,
      parsing: false,
      normalized: true,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'nearest', intersect: false, axis: 'x' },
      layout: { padding: { top: 4, right: 8 } },
      scales: { x: axis(spec.x, c), y: axis(spec.y, c, true) },
      plugins: {
        legend: {
          position: 'top', align: 'start',
          labels: {
            usePointStyle: true, pointStyle: 'line', pointStyleWidth: 28, boxHeight: 8, color: c.ink, padding: 12,
            font: { size: 12 },
            filter: (item, data) => !data.datasets[item.datasetIndex].hiddenInLegend,
            // Muestra de cada serie con su color y su patrón de guiones (no solo color).
            generateLabels: chart => chart.data.datasets.map((ds, i) => ({
              text: ds.label, datasetIndex: i, hidden: !chart.isDatasetVisible(i),
              strokeStyle: ds.borderColor, fillStyle: ds.borderColor, fontColor: c.ink,
              lineWidth: ds.showLine === false ? 0 : Math.max(2, ds.borderWidth), lineDash: ds.borderDash,
              pointStyle: ds.showLine === false ? 'circle' : 'line',
            })),
          },
        },
        tooltip: {
          callbacks: {
            label: ctx => `${ctx.dataset.label}: ${fmt(ctx.parsed.y, Math.abs(ctx.parsed.y) < 100 ? 2 : 1)}`,
            title: items => items.length ? `${spec.x?.title || 'x'}: ${fmt(items[0].parsed.x, 2)}` : '',
          },
        },
      },
    },
    plugins: [markLabels],
  });
}

export function updateChart(chart, spec) {
  if (!chart) return;
  const c = colors();
  chart.data.datasets = spec.datasets.map(mapDataset);
  chart.options.scales.x = axis(spec.x, c);
  chart.options.scales.y = axis(spec.y, c, true);
  chart.update('none');
}

/** Tabla alternativa: une los datasets por valor de x. */
export function tableFromSpec(spec, xLabel) {
  const series = spec.datasets.filter(d => !d.noTable);
  const map = new Map();
  series.forEach((ds, i) => ds.data.forEach(pt => {
    const key = Math.round(pt.x * 1e4) / 1e4;
    if (!map.has(key)) map.set(key, Array(series.length).fill(null));
    const row = map.get(key); if (row[i] === null) row[i] = pt.y;
  }));
  const rows = [...map.entries()].sort((a, b) => a[0] - b[0]);
  return { columns: [xLabel || spec.x?.title || 'x', ...series.map(d => d.label)], rows: rows.map(([x, vals]) => [x, ...vals]) };
}

/** Escribe una <table> accesible en `container`. */
export function renderTable(container, caption, table, decimals = 2) {
  if (!container) return;
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const cell = v => v === null || v === undefined ? '' : typeof v === 'number' ? fmt(v, Number.isInteger(v) ? 0 : decimals) : esc(v);
  let html = `<table class="data-table"><caption>${esc(caption)}</caption><thead><tr>`;
  html += table.columns.map(c => `<th scope="col">${esc(c)}</th>`).join('') + '</tr></thead><tbody>';
  if (!table.rows.length) html += `<tr><td colspan="${table.columns.length}">Sin datos todavía: presiona Ejecutar.</td></tr>`;
  for (const r of table.rows) html += '<tr>' + r.map((v, i) => i === 0 ? `<th scope="row">${cell(v)}</th>` : `<td>${cell(v)}</td>`).join('') + '</tr>';
  container.innerHTML = html + '</tbody></table>';
}

/** Recorta una serie {x, y} a x ≤ t (con interpolación lineal en el borde si `interp`). */
export function upTo(points, t, interp = false) {
  const out = [];
  for (let k = 0; k < points.length; k++) {
    const p = points[k];
    if (p.x <= t + 1e-9) { out.push(p); continue; }
    if (interp && k > 0) {
      const a = points[k - 1];
      if (a.x < t && p.x > a.x) out.push({ x: t, y: a.y + (p.y - a.y) * (t - a.x) / (p.x - a.x) });
    }
    break;
  }
  return out;
}

export function xy(xs, ys) { return xs.map((x, i) => ({ x, y: ys[i] })); }
