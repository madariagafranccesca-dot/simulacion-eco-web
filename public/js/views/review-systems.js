import { PARAMS, run } from '../sims/review-systems.js';
import { summarizeUntil } from '../sims/inventory.js';
import { fmt, pct } from '../lib/format.js';

export default {
  route: 'revision', num: '05', component: 'simReview',
  title: 'Sistemas de revisión: continua vs. periódica', short: 'Sistemas de revisión',
  lead: 'Compara con la misma demanda una política de punto de reorden (Q, ROP) contra una de revisión periódica (T, S) y mide cuánto inventario extra exige revisar solo cada T días.',
  PARAMS, unit: 'Día',
  compute: p => run(p),
  horizon: p => p.days,

  summaries(r, t) {
    return { c: summarizeUntil(r.continuous, r.demand, t), p: summarizeUntil(r.periodic, r.demand, t) };
  },

  kpis(r, p, t) {
    const s = this.summaries(r, t);
    const extra = s.p.avg - s.c.avg;
    return [
      { label: 'ROP de la continua', value: fmt(r.continuous.ROP, 1) + ' u', note: `Pedir ${fmt(p.Q)} u cuando IP ≤ ROP` },
      { label: 'Nivel S de la periódica', value: fmt(r.periodic.S, 1) + ' u', note: `Revisar cada ${fmt(p.T)} días` },
      { label: 'Inventario extra de la periódica', value: (extra < 0 ? '−' : '+') + fmt(Math.abs(extra), 2) + ' u', tone: extra > 0 ? 'warn' : 'ok', note: 'Promedio periódica − continua' },
      { label: 'Unidades perdidas', value: `${fmt(s.c.lost)} · ${fmt(s.p.lost)}`, tone: s.c.lost + s.p.lost > 0 ? 'warn' : 'ok', note: 'Continua · periódica' },
    ];
  },

  rows(r, p, t) {
    const s = this.summaries(r, t);
    return [
      ['Regla de pedido', `Pedir Q = ${fmt(p.Q)} u cuando IP ≤ ${fmt(r.continuous.ROP, 1)}`, `Cada ${fmt(p.T)} días pedir S − IP (S = ${fmt(r.periodic.S, 1)})`],
      ['Horizonte protegido', `L = ${fmt(p.L)} días`, `T + L = ${fmt(p.T + p.L)} días`],
      ['Inventario de seguridad', fmt(r.continuous.SS, 1) + ' u', fmt(r.periodic.SS, 1) + ' u'],
      ['Pedidos emitidos', fmt(s.c.orders), fmt(s.p.orders)],
      ['Inventario promedio', fmt(s.c.avg, 2) + ' u', fmt(s.p.avg, 2) + ' u'],
      ['Unidades perdidas', fmt(s.c.lost), fmt(s.p.lost)],
      ['Tasa de surtido', pct(s.c.fill, 2), pct(s.p.fill, 2)],
    ];
  },

  charts: [
    {
      id: 'comparacion', title: 'Inventario disponible: continua vs. periódica', xLabel: 'Día', decimals: 1,
      build(r, p, t) {
        const s = arr => arr.slice(0, t).map((y, x) => ({ x, y }));
        const ymax = Math.max(...r.continuous.level, ...r.periodic.level) * 1.1;
        return {
          datasets: [
            { label: 'Continua (Q, ROP)', data: s(r.continuous.level), color: 'accent', stepped: true },
            { label: 'Periódica (T, S)', data: s(r.periodic.level), color: 'orange', stepped: true, dash: 'long' },
          ],
          x: { title: 'Día', min: 0, max: p.days - 1 }, y: { title: 'Unidades', min: 0, max: Math.ceil(ymax) },
        };
      },
      aria(r) {
        return `Con la misma demanda, la revisión periódica mantiene en promedio ${fmt(r.periodic.avg, 2)} unidades contra ${fmt(r.continuous.avg, 2)} de la continua, porque protege T + L días en lugar de L.`;
      },
    },
  ],

  formulas: [
    { label: 'Nivel objetivo', tex: 'S = \\bar d\\,(T+L) + z\\,\\sigma_d\\sqrt{T+L}' },
    { label: 'Pedido en cada revisión', tex: 'q_t = S - IP_t' },
  ],

  cards: {
    que: 'Dos políticas de inventario enfrentadas a la misma serie de demanda: la continua revisa todos los días y pide un lote fijo al cruzar el punto de reorden; la periódica revisa cada T días y pide lo necesario para volver al nivel objetivo S.',
    parametros: 'Los mismos de la simulación de punto de reorden (demanda, variabilidad, tiempo de entrega, nivel de servicio, lote, horizonte y semilla) más el periodo de revisión T de la política periódica.',
    efectos: 'La periódica debe cubrir la incertidumbre de T + L días, así que necesita más inventario de seguridad y más inventario promedio. Con T = 1 ambas políticas se parecen. Periodos de revisión largos reducen el trabajo de revisar, pero cuestan capital.',
    utilidad: 'Decidir qué artículos revisar continuamente (alto valor, demanda errática) y cuáles en ciclos fijos (pedidos consolidados a un mismo proveedor, rutas de entrega semanales), y cuantificar el inventario adicional que implica cada calendario de compras.',
  },
};
