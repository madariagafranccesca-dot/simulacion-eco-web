import { PARAMS, run, ROLES } from '../sims/beer-game.js';
import { variance } from '../lib/stats.js';
import { fmt, money } from '../lib/format.js';
import { createBeerChain } from '../ui/anim/beer-chain.js';

let chain = null;
const COLORS = ['accent', 'teal', 'orange', 'purple'];
const DASHES = ['solid', 'long', 'dot', 'dashdot'];

function roleState(r, i, t) {
  if (t <= 0) return { inv: 12, back: 0, order: 4, cost: 0 };
  const w = t - 1;
  return { inv: r.inv[i][w], back: r.back[i][w], order: r.orders[i][w], cost: r.cost[i][w] };
}

const view = {
  route: 'beer-game', num: '07', component: 'simBeerGame',
  title: 'Beer Game (versión simplificada)', short: 'Beer Game',
  lead: 'Una cadena de cerveza con cuatro eslabones, retrasos de envío y de pedido, y un salto de demanda en la semana 5. Corre la regla de decisión automática o juega como minorista.',
  PARAMS, unit: 'Semana',
  horizon: p => p.weeks,
  compute: (p, ctx) => run(p, ctx.mode === 'player' ? Array.from(Alpine.raw(ctx.player)) : null),

  mixin() {
    return {
      mode: 'auto',
      player: [],
      nextOrder: 4,
      setMode(m) {
        if (this.mode === m) return;
        this.mode = m; this.player = [];
        this.recompute();
        if (m === 'player') this.setClock('reset', 0); else this.completeClock();
      },
      sendOrder() {
        if (this.mode !== 'player' || this.player.length >= this.N) return;
        const v = Math.max(0, Math.min(99, Math.round(Number(this.nextOrder) || 0)));
        this.nextOrder = v;
        this.player.push(v);
        this.recompute();
        const L = this.player.length;
        this.setClock(L >= this.N ? 'done' : 'paused', L);
      },
      get playerInfo() {
        this.rev;
        const r = this.result; if (!r) return null;
        const w = Math.min(this.player.length, this.N - 1);
        return { week: w + 1, demand: r.demand[w], inv: r.inv[0][w], back: r.back[0][w] };
      },
      get chainText() {
        this.rev;
        const r = this.result; if (!r) return '';
        return `Semana ${fmt(this.t)}: ` + ROLES.map((name, i) => {
          const s = roleState(r, i, this.t);
          return `${name} con ${fmt(s.inv)} cajas en inventario, ${fmt(s.back)} pendientes y último pedido de ${fmt(s.order)}`;
        }).join('; ') + '.';
      },
      mountChain(el) {
        chain = createBeerChain(el);
        view.onDraw(this.result, this.params, this.t, this, 0);
      },
    };
  },

  buttons(b, ctx) { return ctx.mode === 'player' ? { play: false, pause: false, reset: true } : b; },
  chipText(ctx) {
    if (ctx.mode !== 'player') return null;
    const L = ctx.player.length, N = ctx.N;
    return L >= N ? `Completada · Semana ${fmt(N)} de ${fmt(N)}` : L === 0 ? `Reiniciada · Semana 0 de ${fmt(N)}` : `Tu turno · Semana ${fmt(L)} de ${fmt(N)}`;
  },
  chipTone(ctx) {
    if (ctx.mode !== 'player') return null;
    const L = ctx.player.length;
    return L >= ctx.N ? 'ok' : L === 0 ? 'muted' : 'accent';
  },
  onReset(ctx) { if (ctx.mode === 'player') { ctx.player = []; ctx.recompute(); } },
  onDefaults(ctx) { ctx.mode = 'auto'; ctx.player = []; ctx.nextOrder = 4; },
  afterParams(ctx) {
    if (ctx.mode === 'player') {
      const L = Math.min(ctx.player.length, ctx.N);
      ctx.setClock(L >= ctx.N ? 'done' : L === 0 ? 'reset' : 'paused', L);
    }
  },
  onDraw(r, p, t, ctx, ms) {
    if (!chain || !r) return;
    const max = Math.max(12, ...r.inv.flat(), ...r.back.flat());
    chain.update(ROLES.map((_, i) => roleState(r, i, t)), ms, max);
  },

  kpis(r, p, t) {
    const n = Math.min(t, p.weeks);
    const cost = i => n ? r.cost[i][n - 1] : 0;
    const total = [0, 1, 2, 3].reduce((s, i) => s + cost(i), 0);
    const vD = variance(r.demand.slice(0, n));
    const ratio = n >= 2 ? variance(r.orders[3].slice(0, n)) / (vD || 1) : NaN;
    const peak = n ? Math.max(...r.orders[3].slice(0, n)) : NaN;
    return [
      { label: 'Costo total de la cadena', value: money(total), note: `Hasta la semana ${fmt(n)}` },
      { label: 'Costo del minorista', value: money(cost(0)), note: '$0.50 por caja en inventario, $1 por pendiente' },
      { label: 'Amplificación en la fábrica', value: isFinite(ratio) ? '×' + fmt(ratio, 2) : '—', tone: ratio > 5 ? 'warn' : 'ok', note: 'Var(pedidos fábrica) / Var(demanda)' },
      { label: 'Pico de pedidos de la fábrica', value: isFinite(peak) ? fmt(peak) + ' cajas' : '—', tone: peak > 8 ? 'warn' : '', note: 'La demanda sube de 4 a 8 cajas' },
    ];
  },

  charts: [
    {
      id: 'pedidos', title: 'Pedidos semanales por eslabón', xLabel: 'Semana', decimals: 0,
      build(r, p, t) {
        const s = arr => arr.slice(0, t).map((y, w) => ({ x: w + 1, y }));
        const hi = Math.max(...r.demand, ...r.orders.flat());
        return {
          datasets: [
            { label: 'Demanda del consumidor', data: s(r.demand), color: 'ref', dash: 'ref', stepped: true, width: 1.75 },
            ...ROLES.map((name, i) => ({ label: name, data: s(r.orders[i]), color: COLORS[i], dash: DASHES[i], stepped: true, width: i === 3 ? 2.5 : 1.75 })),
          ],
          x: { title: 'Semana', min: 1, max: p.weeks }, y: { title: 'Cajas pedidas', min: 0, max: Math.ceil(hi * 1.08) },
        };
      },
      aria(r) {
        return `La demanda del consumidor pasa de 4 a 8 cajas, pero los pedidos de la fábrica llegan a ${fmt(Math.max(...r.orders[3]))} cajas: su varianza es ${fmt(r.ratios[3], 1)} veces la de la demanda.`;
      },
    },
    {
      id: 'neto', title: 'Inventario neto', xLabel: 'Semana', decimals: 0,
      build(r, p, t) {
        const s = arr => arr.slice(0, t).map((y, w) => ({ x: w + 1, y }));
        const all = r.net.flat();
        return {
          datasets: [
            ...ROLES.map((name, i) => ({ label: name, data: s(r.net[i]), color: COLORS[i], dash: DASHES[i], stepped: true, width: 1.75 })),
            { label: 'Cero', data: [{ x: 1, y: 0 }, { x: p.weeks, y: 0 }], color: 'ref', dash: 'ref', width: 1, hideLegend: true, noTable: true },
          ],
          x: { title: 'Semana', min: 1, max: p.weeks }, y: { title: 'Inventario − pendientes (cajas)', min: Math.floor(Math.min(0, ...all) * 1.08), max: Math.ceil(Math.max(...all) * 1.08) },
        };
      },
      aria(r) {
        const lows = r.net.map(n => Math.min(...n));
        return `El inventario neto cae por debajo de cero cuando la cadena no alcanza a surtir: el mínimo es ${ROLES.map((n, i) => `${fmt(lows[i])} en ${n.toLowerCase()}`).join(', ')}; después se acumula exceso.`;
      },
    },
  ],

  formulas: [
    { label: 'Pronóstico suavizado', tex: '\\hat E_t = \\theta D_t + (1-\\theta)\\hat E_{t-1}' },
    { label: 'Regla de pedido (anclaje y ajuste)', tex: 'O_t = \\max\\left(0,\\ \\hat E_t + \\alpha\\,(S^* - S_t - \\beta\\,SL_t)\\right)' },
  ],

  cards: {
    que: 'Una versión simplificada del juego de la cerveza del MIT: minorista, mayorista, distribuidor y fábrica, con dos semanas de retraso en los envíos y una en los pedidos. La demanda del consumidor salta de 4 a 8 cajas en la semana 5 y cada eslabón decide cuánto pedir con información local.',
    parametros: 'α es qué tanto se corrige la brecha de inventario cada semana; β, cuánto se toma en cuenta lo ya pedido y en camino; θ, qué tan rápido se actualiza el pronóstico; S*, el inventario deseado. También el ruido de la demanda, el número de semanas y la semilla.',
    efectos: 'Ignorar la línea de suministro (β bajo) lleva a pedir de más mientras llegan los pedidos anteriores: aparecen faltantes, luego exceso y pedidos de la fábrica muy por encima de 8 cajas. Con β = 1 la amplificación y el costo bajan de forma notable.',
    utilidad: 'Vivir en clase por qué una cadena oscila aunque nadie se equivoque a propósito, discutir políticas de reabastecimiento con retrasos, el valor de compartir información y por qué los indicadores de cada área deben incluir lo que está en tránsito.',
  },
};

export default view;
