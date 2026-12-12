// 07 · Beer Game (versión simplificada). Modelo portado sin cambios de docs/sims-reference.js.
import { mulberry32, normal } from '../lib/random.js';
import { variance } from '../lib/stats.js';

export const PARAMS = [
  { key: 'alpha', label: 'Corrección del inventario', min: 0, max: 1, step: 0.05, default: 0.3, unit: '', help: 'Fracción de la brecha de inventario que se intenta cerrar cada semana (α).' },
  { key: 'beta', label: 'Atención a la línea de suministro', min: 0, max: 1, step: 0.05, default: 0.15, unit: '', help: 'Cuánto se descuenta lo ya pedido y en camino (β). 1 = se toma en cuenta todo.' },
  { key: 'theta', label: 'Suavizamiento del pronóstico', min: 0.05, max: 1, step: 0.05, default: 0.25, unit: '', help: 'Peso del último pedido recibido en el pronóstico (θ).' },
  { key: 'target', label: 'Inventario deseado', min: 0, max: 40, step: 1, default: 12, unit: 'cajas', help: 'Inventario neto que cada eslabón quiere mantener (S*).' },
  { key: 'noise', label: 'Ruido de la demanda', min: 0, max: 3, step: 0.5, default: 1, unit: 'cajas', help: 'Desviación estándar de la demanda del consumidor alrededor de la base.' },
  { key: 'weeks', label: 'Semanas', min: 20, max: 52, step: 1, default: 36, unit: 'semanas', help: 'Duración del juego.' },
  { key: 'seed', label: 'Semilla', type: 'seed', min: 1, max: 999999, step: 1, default: 42, unit: '', help: 'Misma semilla, misma demanda del consumidor.' },
];

export const CONSTANTS = { shipDelay: 2, orderDelay: 1, init: 12, base: 4, stepTo: 8, stepWeek: 4, hold: 0.5, backCost: 1 };
export const ROLES = ['Minorista', 'Mayorista', 'Distribuidor', 'Fábrica'];

export function beerGame(p) {
  const rng = mulberry32(p.seed); const W = p.weeks, sd = p.shipDelay, od = p.orderDelay;
  const roles = [0, 1, 2, 3].map(() => ({ inv: p.init, back: 0, exp: p.base, onOrder: p.base * (sd + od), cost: 0 }));
  const ship = [0, 1, 2, 3].map(() => Array(sd).fill(p.base));
  const ordp = [0, 1, 2, 3].map(() => Array(od).fill(p.base));
  const H = { demand: [], orders: [[], [], [], []], net: [[], [], [], []], cost: [[], [], [], []] };
  // Registro adicional por semana para la cadena animada (no altera el algoritmo).
  const snap = { inv: [[], [], [], []], back: [[], [], [], []] };
  for (let w = 0; w < W; w++) {
    const base = w < p.stepWeek ? p.base : p.stepTo;
    const dem = Math.max(0, Math.round(base + p.noise * normal(rng))); H.demand.push(dem);
    for (let i = 0; i < 4; i++) {
      const r = roles[i]; const got = ship[i].shift(); r.inv += got; r.onOrder -= got;
      const inc = i === 0 ? dem : ordp[i].shift(); r.lastIn = inc;
      const need = r.back + inc; const out = Math.min(r.inv, need); r.inv -= out; r.back = need - out;
      if (i > 0) ship[i - 1].push(out);
    }
    for (let i = 0; i < 4; i++) {
      const r = roles[i];
      r.exp = p.theta * r.lastIn + (1 - p.theta) * r.exp;
      let O = Math.max(0, Math.round(r.exp + p.alpha * (p.target - (r.inv - r.back) - p.beta * r.onOrder)));
      if (i === 0 && p.player && w < p.player.length) O = Math.max(0, Math.round(p.player[w]));
      r.onOrder += O;
      if (i < 3) ordp[i + 1].push(O); else ship[3].push(O);
      r.cost += p.hold * r.inv + p.backCost * r.back;
      H.orders[i].push(O); H.net[i].push(r.inv - r.back); H.cost[i].push(r.cost);
      snap.inv[i].push(r.inv); snap.back[i].push(r.back);
    }
  }
  const vD = variance(H.demand);
  return { ...H, ...snap, roles, ratios: H.orders.map(o => variance(o) / (vD || 1)), total: roles.reduce((s, r) => s + r.cost, 0) };
}

/** Corre el juego con las constantes de la especificación. `player` = pedidos del minorista tecleados. */
export function run(params, player = null) {
  return beerGame({ ...CONSTANTS, ...params, player });
}
