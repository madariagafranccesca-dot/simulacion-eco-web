// 03 · Cantidad económica de pedido (EOQ). Modelo portado sin cambios de docs/sims-reference.js.

export const PARAMS = [
  { key: 'D', label: 'Demanda anual', min: 100, max: 10000, step: 50, default: 1200, unit: 'u/año', help: 'Unidades que se consumen en un año, a ritmo constante.' },
  { key: 'S', label: 'Costo por pedido', min: 5, max: 500, step: 5, default: 50, unit: '$', help: 'Costo fijo de emitir y recibir un pedido, sin importar su tamaño.' },
  { key: 'H', label: 'Costo de mantener', min: 0.25, max: 20, step: 0.25, default: 2, unit: '$/u·año', help: 'Costo de tener una unidad almacenada durante un año.' },
  { key: 'L', label: 'Tiempo de entrega', min: 0, max: 30, step: 1, default: 5, unit: 'días', help: 'Días entre emitir un pedido y recibirlo.' },
  { key: 'Qc', label: 'Lote a comparar', min: 20, max: 1000, step: 5, default: 300, unit: 'u', help: 'Tamaño de lote alternativo para medir cuánto cuesta alejarse de Q*.' },
];

export const DAYS = 365;

export function eoq(p) {
  const D = p.D, S = p.S, H = p.H, days = p.days || 365;
  const Q = Math.sqrt(2 * D * S / H);
  const tc = q => D * S / q + H * q / 2;
  const TC = tc(Q), N = D / Q, T = days * Q / D, ROP = D / days * (p.L || 0);
  const Qc = p.Qc || Q, penalty = (tc(Qc) - TC) / TC;
  const qs = [], hold = [], ord = [], tot = [];
  for (let k = 1; k <= 60; k++) { const q = Q * 3 * k / 60; qs.push(q); hold.push(H * q / 2); ord.push(D * S / q); tot.push(tc(q)); }
  const saw = { xs: [], ys: [] }; const cyc = days * Qc / D;
  for (let t = 0; t <= days; t += cyc) { saw.xs.push(t, Math.min(days, t + cyc)); saw.ys.push(Qc, Qc - Qc * Math.min(1, (days - t) / cyc)); }
  return { Q, TC, N, T, ROP, Qc, TCc: tc(Qc), penalty, curve: { qs, hold, ord, tot }, saw, tc };
}

export function run(params) { return eoq({ ...params, days: DAYS }); }
