// ===== Utilidades: PRNG con semilla y distribuciones =====
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normal(rng) { let u = 0; while (u === 0) u = rng(); const v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function expo(rng, rate) { return -Math.log(1 - rng()) / rate; }
function poisson(rng, lam) { const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= rng(); } while (p > L); return k - 1; }
function mean(a) { return a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0; }
function variance(a) { const m = mean(a); return a.length > 1 ? a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1) : 0; }
function invNorm(p) {
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  const pl = 0.02425, ph = 1 - pl; let q, r;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p <= ph) { q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}
function fmt(x, dec) { if (!isFinite(x)) return '—'; return Number(x).toLocaleString('es-MX', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); }

// ===== Gráfica: rutas SVG (viewBox 1000x400) + marcas en % =====
function niceStep(range, n) { const raw = range / Math.max(1, n); const p = Math.pow(10, Math.floor(Math.log10(raw))); const f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }
function chart(series, o) {
  o = o || {};
  let xs = [], ys = [];
  series.forEach(s => { xs = xs.concat(s.xs); ys = ys.concat(s.ys); });
  const xmin = o.xmin ?? Math.min(...xs), xmax = o.xmax ?? Math.max(...xs);
  let ymin = o.ymin ?? Math.min(0, ...ys), ymax = o.ymax ?? Math.max(...ys);
  if (ymax === ymin) ymax = ymin + 1;
  const ys0 = niceStep(ymax - ymin, o.yn || 4); ymax = Math.ceil(ymax / ys0) * ys0; ymin = Math.floor(ymin / ys0) * ys0;
  const X = x => ((x - xmin) / ((xmax - xmin) || 1)) * 1000;
  const Y = y => 400 - ((y - ymin) / ((ymax - ymin) || 1)) * 400;
  const out = { grid: '', xt: [], yt: [], marks: [] };
  series.forEach((s, i) => {
    let d = '';
    for (let k = 0; k < s.xs.length; k++) {
      if (s.ys[k] == null || !isFinite(s.ys[k])) continue;
      const cmd = d === '' ? 'M' : (s.step ? 'H' + X(s.xs[k]).toFixed(1) + 'V' : 'L');
      d += s.step && d !== '' ? cmd + Y(s.ys[k]).toFixed(1) : cmd + X(s.xs[k]).toFixed(1) + ' ' + Y(s.ys[k]).toFixed(1);
    }
    out['s' + i] = d || 'M0 400';
  });
  for (let y = ymin; y <= ymax + 1e-9; y += ys0) { out.grid += 'M0 ' + Y(y).toFixed(1) + 'H1000'; out.yt.push({ l: fmt(y, ys0 < 1 ? 1 : 0), p: (Y(y) / 4).toFixed(2) }); }
  const xs0 = niceStep(xmax - xmin, o.xn || 6);
  for (let x = Math.ceil(xmin / xs0) * xs0; x <= xmax + 1e-9; x += xs0) out.xt.push({ l: fmt(x, xs0 < 1 ? 1 : 0), p: (X(x) / 10).toFixed(2) });
  (o.marks || []).forEach(m => out.marks.push({ left: (X(m.x) / 10).toFixed(2), top: (Y(m.y) / 4).toFixed(2), l: m.l || '' }));
  out.xmin = xmin; out.xmax = xmax; out.ymin = ymin; out.ymax = ymax;
  return out;
}

// ===== 1. Oferta y demanda =====
function supplyDemand(p) {
  const a = p.a, b = p.b, c = p.c, d = p.d, t = p.tax || 0;
  const P0 = (a - c) / (b + d), Q0 = a - b * P0;               // sin impuesto
  const P = (a - c + d * t) / (b + d), Q = a - b * P;          // precio al consumidor con impuesto
  const Ps = P - t;                                            // precio que recibe el productor
  const pMaxD = a / b, pMinS = -c / d;
  const CS = 0.5 * Q * (pMaxD - P), PS = 0.5 * Q * (Ps - pMinS);
  const tax = t * Q, DWL = 0.5 * t * (Q0 - Q);
  let shortage = 0, surplus = 0;
  if (p.ceiling > 0 && p.ceiling < P) shortage = (a - b * p.ceiling) - (c + d * (p.ceiling - t));
  if (p.floor > 0 && p.floor > P) surplus = (c + d * (p.floor - t)) - (a - b * p.floor);
  const cob = [p.P0]; let pr = p.P0;                           // telaraña: Qs_t = c + d·(P_t − t); P_{t+1} = (a − Qs_t)/b
  for (let k = 1; k <= (p.periods || 20); k++) { const qs = c + d * (pr - t); pr = Math.max(0, (a - qs) / b); cob.push(pr); }
  return { P, Q, Ps, P0, Q0, CS, PS, tax, DWL, shortage, surplus, cobweb: cob, stable: d < b };
}

// ===== 2. Interés compuesto =====
function compound(p) {
  const r = p.rate / 100, m = p.m, n = p.years, pmt = p.pmt || 0, inf = (p.inflation || 0) / 100;
  const fv = (rate, y) => {
    if (m === 0) return p.pv * Math.exp(rate * y) + (pmt > 0 && rate > 0 ? pmt * 12 * (Math.exp(rate * y) - 1) / rate : pmt * 12 * y);
    const i = rate / m, N = m * y;
    return p.pv * Math.pow(1 + i, N) + (i > 0 ? pmt * (Math.pow(1 + i, N) - 1) / i : pmt * N);
  };
  const years = [], A = [], B = [], contrib = [], real = [];
  for (let y = 0; y <= n; y++) {
    years.push(y); A.push(fv(r, y)); B.push(fv((p.rateB || 0) / 100, y));
    contrib.push(p.pv + pmt * (m === 0 ? 12 : m) * y); real.push(fv(r, y) / Math.pow(1 + inf, y));
  }
  const ear = m === 0 ? Math.exp(r) - 1 : Math.pow(1 + r / m, m) - 1;
  const FV = A[n], paid = contrib[n];
  return { years, A, B, contrib, real, FV, FVB: B[n], interest: FV - paid, paid, ear, realFV: real[n], double: ear > 0 ? Math.log(2) / Math.log(1 + ear) : Infinity };
}

// ===== 3. Cantidad económica de pedido (EOQ) =====
function eoq(p) {
  const D = p.D, S = p.S, H = p.H, days = p.days || 365;
  const Q = Math.sqrt(2 * D * S / H);
  const tc = q => D * S / q + H * q / 2;
  const TC = tc(Q), N = D / Q, T = days * Q / D, ROP = D / days * (p.L || 0);
  const Qc = p.Qc || Q, penalty = (tc(Qc) - TC) / TC;
  const qs = [], hold = [], ord = [], tot = [];
  for (let k = 1; k <= 60; k++) { const q = Q * 3 * k / 60; qs.push(q); hold.push(H * q / 2); ord.push(D * S / q); tot.push(tc(q)); }
  const saw = { xs: [], ys: [] }; const cyc = days * Qc / D;
  for (let t = 0; t <= days; t += cyc) { saw.xs.push(t, Math.min(days, t + cyc)); saw.ys.push(Qc, Qc - Qc * Math.min(1, (days - t) / cyc)); }
  return { Q, TC, N, T, ROP, Qc, TCc: tc(Qc), penalty, curve: { qs, hold, ord, tot }, saw };
}

// ===== 4/5. Inventario con demanda variable (revisión continua y periódica) =====
function demandSeries(p) { const rng = mulberry32(p.seed); const out = []; for (let t = 0; t < p.days; t++) out.push(Math.max(0, Math.round(p.dMean + p.dSd * normal(rng)))); return out; }
function safety(p, horizon) { const z = invNorm(p.service / 100); return { z, SS: z * p.dSd * Math.sqrt(horizon) }; }
function simInventory(p, policy, demand) {
  // ventas perdidas; pedidos llegan al inicio del día t+L
  const { z, SS } = safety(p, policy === 'periodic' ? p.T + p.L : p.L);
  const ROP = p.dMean * p.L + SS, S = p.dMean * (p.T + p.L) + SS;
  let onHand = policy === 'periodic' ? Math.round(S) : Math.round(ROP + p.Q);
  const pipe = []; const level = [], ip = []; let lost = 0, total = 0, orders = 0, stockDays = 0;
  for (let t = 0; t < demand.length; t++) {
    for (let k = pipe.length - 1; k >= 0; k--) if (pipe[k].at === t) { onHand += pipe[k].q; pipe.splice(k, 1); }
    const d = demand[t]; total += d; const sold = Math.min(onHand, d); lost += d - sold; if (d > sold) stockDays++; onHand -= sold;
    const IP = onHand + pipe.reduce((s, x) => s + x.q, 0);
    if (policy === 'continuous' && IP <= ROP) { pipe.push({ at: t + p.L, q: p.Q }); orders++; }
    if (policy === 'periodic' && t % p.T === 0) { const q = Math.max(0, Math.round(S - IP)); if (q > 0) { pipe.push({ at: t + p.L, q }); orders++; } }
    level.push(onHand); ip.push(IP);
  }
  return { z, SS, ROP, S, level, ip, lost, total, orders, stockDays, fill: total ? 1 - lost / total : 1, avg: mean(level) };
}

// ===== 6. Efecto látigo =====
function bullwhip(p) {
  const rng = mulberry32(p.seed); const D = [];
  for (let t = 0; t < p.periods; t++) D.push(p.dMean + p.dSd * normal(rng));
  const stages = []; let input = D;
  for (let k = 0; k < 4; k++) {
    const q = []; let prevS = null;
    for (let t = 0; t < input.length; t++) {
      const w = input.slice(Math.max(0, t - p.p + 1), t + 1); const S = p.L * mean(w);
      if (prevS === null) prevS = S;
      let qt = input[t] + (S - prevS); prevS = S; if (p.clip) qt = Math.max(0, qt); q.push(qt);
    }
    stages.push(q); input = q;
  }
  const warm = Math.min(20, Math.floor(p.periods / 4)); const vD = variance(D.slice(warm));
  const ratios = stages.map(q => variance(q.slice(warm)) / vD);
  const bound = 1 + 2 * p.L / p.p + 2 * p.L * p.L / (p.p * p.p);
  return { D, stages, ratios, bound };
}

// ===== 7. Beer Game (simplificado) =====
function beerGame(p) {
  const rng = mulberry32(p.seed); const W = p.weeks, sd = p.shipDelay, od = p.orderDelay;
  const roles = [0, 1, 2, 3].map(() => ({ inv: p.init, back: 0, exp: p.base, onOrder: p.base * (sd + od), cost: 0 }));
  const ship = [0, 1, 2, 3].map(() => Array(sd).fill(p.base));
  const ordp = [0, 1, 2, 3].map(() => Array(od).fill(p.base));
  const H = { demand: [], orders: [[], [], [], []], net: [[], [], [], []], cost: [[], [], [], []] };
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
    }
  }
  const vD = variance(H.demand);
  return { ...H, roles, ratios: H.orders.map(o => variance(o) / (vD || 1)), total: roles.reduce((s, r) => s + r.cost, 0) };
}

// ===== 8. Colas y cuellos de botella =====
function fact(n) { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; }
function mmc(l, mu, c) {
  const a = l / mu, rho = a / c;
  if (rho >= 1) return { rho, stable: false, P0: 0, Pw: 1, Lq: Infinity, Wq: Infinity, W: Infinity, L: Infinity };
  let sum = 0; for (let k = 0; k < c; k++) sum += Math.pow(a, k) / fact(k);
  const last = Math.pow(a, c) / (fact(c) * (1 - rho)); const P0 = 1 / (sum + last);
  const Pw = last * P0, Lq = Pw * rho / (1 - rho), Wq = Lq / l, W = Wq + 1 / mu;
  return { rho, stable: true, P0, Pw, Lq, Wq, W, L: l * W };
}
function simQueue(p) {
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
function serialLine(lambda, st) {
  const cap = Math.min(...st.map(s => s.mu * s.c)); const thr = Math.min(lambda, cap);
  const rows = st.map(s => { const m = mmc(lambda, s.mu, s.c); return { name: s.name, util: lambda / (s.mu * s.c), L: m.L, W: m.W, stable: m.stable }; });
  let b = 0; rows.forEach((r, i) => { if (r.util > rows[b].util) b = i; });
  const stable = rows.every(r => r.stable);
  return { rows, cap, thr, bottleneck: b, stable, Ltot: stable ? rows.reduce((s, r) => s + r.L, 0) : Infinity, Wtot: stable ? rows.reduce((s, r) => s + r.W, 0) : Infinity };
}
return { mulberry32, normal, expo, poisson, mean, variance, invNorm, fmt, chart, supplyDemand, compound, eoq, demandSeries, safety, simInventory, bullwhip, beerGame, mmc, simQueue, serialLine };
