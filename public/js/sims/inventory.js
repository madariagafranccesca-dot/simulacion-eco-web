// Inventario con demanda variable (compartido por 04 · Punto de reorden y 05 · Sistemas de revisión).
// Portado sin cambios de docs/sims-reference.js.
import { mulberry32, normal } from '../lib/random.js';
import { invNorm, mean } from '../lib/stats.js';

/** Serie diaria D_t = max(0, round(d̄ + σd·N(0,1))) con mulberry32(seed). */
export function demandSeries(p) {
  const rng = mulberry32(p.seed); const out = [];
  for (let t = 0; t < p.days; t++) out.push(Math.max(0, Math.round(p.dMean + p.dSd * normal(rng))));
  return out;
}

/** z = Φ⁻¹(NS) y SS = z·σd·√horizonte. */
export function safety(p, horizon) { const z = invNorm(p.service / 100); return { z, SS: z * p.dSd * Math.sqrt(horizon) }; }

/** Simulación diaria con ventas perdidas; los pedidos llegan al inicio del día t + L. */
export function simInventory(p, policy, demand) {
  const { z, SS } = safety(p, policy === 'periodic' ? p.T + p.L : p.L);
  const ROP = p.dMean * p.L + SS, S = p.dMean * (p.T + p.L) + SS;
  let onHand = policy === 'periodic' ? Math.round(S) : Math.round(ROP + p.Q);
  const pipe = []; const level = [], ip = []; let lost = 0, total = 0, orders = 0, stockDays = 0;
  // Registros por día para que la UI recalcule KPI "hasta el día t" (no alteran el algoritmo).
  const lostByDay = [], ordersByDay = [], stockoutByDay = [];
  for (let t = 0; t < demand.length; t++) {
    for (let k = pipe.length - 1; k >= 0; k--) if (pipe[k].at === t) { onHand += pipe[k].q; pipe.splice(k, 1); }
    const d = demand[t]; total += d; const sold = Math.min(onHand, d); lost += d - sold; if (d > sold) stockDays++; onHand -= sold;
    const IP = onHand + pipe.reduce((s, x) => s + x.q, 0);
    let ordered = 0;
    if (policy === 'continuous' && IP <= ROP) { pipe.push({ at: t + p.L, q: p.Q }); orders++; ordered = p.Q; }
    if (policy === 'periodic' && t % p.T === 0) { const q = Math.max(0, Math.round(S - IP)); if (q > 0) { pipe.push({ at: t + p.L, q }); orders++; ordered = q; } }
    level.push(onHand); ip.push(IP);
    lostByDay.push(d - sold); ordersByDay.push(ordered); stockoutByDay.push(d > sold ? 1 : 0);
  }
  return { z, SS, ROP, S, level, ip, lost, total, orders, stockDays, fill: total ? 1 - lost / total : 1, avg: mean(level), lostByDay, ordersByDay, stockoutByDay };
}

/** Indicadores acumulados hasta el día `t` (exclusivo), a partir de una corrida completa. */
export function summarizeUntil(res, demand, t) {
  const n = Math.max(0, Math.min(t, demand.length));
  let lost = 0, total = 0, orders = 0, stockDays = 0, sum = 0;
  for (let k = 0; k < n; k++) {
    lost += res.lostByDay[k]; total += demand[k]; orders += res.ordersByDay[k] > 0 ? 1 : 0;
    stockDays += res.stockoutByDay[k]; sum += res.level[k];
  }
  return { lost, total, orders, stockDays, fill: total ? 1 - lost / total : 1, avg: n ? sum / n : 0 };
}
