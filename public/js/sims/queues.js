// 08 · Teoría de colas y cuellos de botella. Modelos portados sin cambios de docs/sims-reference.js.
// Tasas por hora; la UI muestra los tiempos en minutos (× 60).
import { mulberry32, expo } from '../lib/random.js';
import { factorial as fact } from '../lib/stats.js';

export const PARAMS = [
  { key: 'lambda', label: 'Tasa de llegadas', min: 0.5, max: 20, step: 0.1, default: 4, unit: 'clientes/h', help: 'Clientes que llegan por hora en promedio (λ), con llegadas de Poisson.' },
  { key: 'mu', label: 'Tasa de servicio por servidor', min: 0.5, max: 20, step: 0.1, default: 5, unit: 'clientes/h', help: 'Clientes que atiende un servidor por hora en promedio (μ).' },
  { key: 'c', label: 'Servidores', min: 1, max: 6, step: 1, default: 1, unit: '', help: 'Número de servidores en paralelo que comparten una sola fila.' },
  { key: 'hours', label: 'Horas simuladas', min: 8, max: 500, step: 4, default: 100, unit: 'h', help: 'Duración de la simulación por eventos discretos.' },
  { key: 'lam2', label: 'Llegadas a la línea', min: 0.5, max: 10, step: 0.1, default: 3.5, unit: 'u/h', help: 'Unidades por hora que entran a la línea de tres estaciones.' },
  { key: 'mu1', label: 'Capacidad estación 1', min: 0.5, max: 12, step: 0.1, default: 6, unit: 'u/h', help: 'Unidades por hora que procesa la estación 1.' },
  { key: 'mu2', label: 'Capacidad estación 2', min: 0.5, max: 12, step: 0.1, default: 4, unit: 'u/h', help: 'Unidades por hora que procesa la estación 2.' },
  { key: 'mu3', label: 'Capacidad estación 3', min: 0.5, max: 12, step: 0.1, default: 5, unit: 'u/h', help: 'Unidades por hora que procesa la estación 3.' },
  { key: 'seed', label: 'Semilla', type: 'seed', min: 1, max: 999999, step: 1, default: 42, unit: '', help: 'Misma semilla, mismas llegadas y servicios.' },
];

export { fact };

/** Modelo analítico M/M/c (Erlang C). */
export function mmc(l, mu, c) {
  const a = l / mu, rho = a / c;
  if (rho >= 1) return { rho, stable: false, P0: 0, Pw: 1, Lq: Infinity, Wq: Infinity, W: Infinity, L: Infinity };
  let sum = 0; for (let k = 0; k < c; k++) sum += Math.pow(a, k) / fact(k);
  const last = Math.pow(a, c) / (fact(c) * (1 - rho)); const P0 = 1 / (sum + last);
  const Pw = last * P0, Lq = Pw * rho / (1 - rho), Wq = Lq / l, W = Wq + 1 / mu;
  return { rho, stable: true, P0, Pw, Lq, Wq, W, L: l * W };
}

/** Simulación por eventos discretos M/M/c FIFO; serie muestreada en 200 intervalos. */
export function simQueue(p) {
  const rng = mulberry32(p.seed); let t = 0, nextA = expo(rng, p.lambda);
  const dep = Array(p.c).fill(Infinity); const q = []; let area = 0, last = 0, n = 0, served = 0, waitSum = 0, maxQ = 0;
  const series = { t: [], n: [] }; let nextS = 0;
  while (true) {
    let s = 0; for (let k = 1; k < p.c; k++) if (dep[k] < dep[s]) s = k;
    const tn = Math.min(nextA, dep[s]); if (tn > p.hours) break;
    while (nextS <= tn) { series.t.push(nextS); series.n.push(n); nextS += p.hours / 200; }
    area += n * (tn - last); last = tn; t = tn;
    if (nextA <= dep[s]) {
      n++; let free = dep.indexOf(Infinity);
      if (free >= 0) { dep[free] = t + expo(rng, p.mu); served++; } else { q.push(t); maxQ = Math.max(maxQ, q.length); }
      nextA = t + expo(rng, p.lambda);
    } else {
      n--; if (q.length) { const a = q.shift(); waitSum += t - a; served++; dep[s] = t + expo(rng, p.mu); } else dep[s] = Infinity;
    }
  }
  while (nextS <= p.hours) { series.t.push(nextS); series.n.push(n); nextS += p.hours / 200; }
  return { Lsim: area / Math.max(last, 1e-9), Wqsim: served ? waitSum / served : 0, maxQ, series, inSystem: n, queue: q.length };
}

/** Línea en serie (red de Jackson): cada estación M/M/c con la misma λ. */
export function serialLine(lambda, st) {
  const cap = Math.min(...st.map(s => s.mu * s.c)); const thr = Math.min(lambda, cap);
  const rows = st.map(s => { const m = mmc(lambda, s.mu, s.c); return { name: s.name, util: lambda / (s.mu * s.c), L: m.L, W: m.W, stable: m.stable }; });
  let b = 0; rows.forEach((r, i) => { if (r.util > rows[b].util) b = i; });
  const stable = rows.every(r => r.stable);
  return { rows, cap, thr, bottleneck: b, stable, Ltot: stable ? rows.reduce((s, r) => s + r.L, 0) : Infinity, Wtot: stable ? rows.reduce((s, r) => s + r.W, 0) : Infinity };
}

export function run(p) {
  return {
    mm: mmc(p.lambda, p.mu, p.c),
    sim: simQueue({ lambda: p.lambda, mu: p.mu, c: p.c, hours: p.hours, seed: p.seed }),
    line: serialLine(p.lam2, [
      { name: 'Estación 1', mu: p.mu1, c: 1 },
      { name: 'Estación 2', mu: p.mu2, c: 1 },
      { name: 'Estación 3', mu: p.mu3, c: 1 },
    ]),
  };
}
