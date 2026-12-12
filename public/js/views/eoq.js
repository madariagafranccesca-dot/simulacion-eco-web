import { PARAMS, run, DAYS } from '../sims/eoq.js';
import { fmt, money } from '../lib/format.js';
import { upTo } from '../ui/chart.js';

export default {
  route: 'eoq', num: '03', component: 'simEoq',
  title: 'Cantidad económica de pedido (EOQ)', short: 'EOQ',
  lead: 'Encuentra el tamaño de lote que equilibra el costo de pedir con el de mantener inventario, y mide cuánto cuesta alejarse de él.',
  PARAMS, unit: 'Día',
  compute: p => run(p),
  horizon: () => DAYS,

  kpis(r) {
    const sign = r.penalty >= 0 ? '+' : '−';
    return [
      { label: 'Lote óptimo Q*', value: fmt(r.Q, 1) + ' u', note: '√(2DS/H)' },
      { label: 'Costo total anual CT*', value: money(r.TC), note: 'Pedir + mantener en Q*' },
      { label: 'Pedidos al año N', value: fmt(r.N, 2), note: 'D / Q*' },
      { label: 'Tiempo entre pedidos T', value: fmt(r.T, 1) + ' días', note: '365 · Q* / D' },
      { label: 'Punto de reorden ROP', value: fmt(r.ROP, 2) + ' u', note: 'Demanda durante el tiempo de entrega' },
      { label: `Sobrecosto de Qc = ${fmt(r.Qc)}`, value: `${sign}${fmt(Math.abs(r.penalty) * 100, 1)}%`, tone: r.penalty > 0.1 ? 'warn' : '', note: `CT(Qc) = ${money(r.TCc)}` },
    ];
  },

  charts: [
    {
      id: 'costos', title: 'Costos anuales según el tamaño del lote', xLabel: 'Tamaño del lote Q (u)', decimals: 1,
      build(r, p) {
        const xmax = Math.max(3 * r.Q, 1.2 * r.Qc), n = 120;
        const hold = [], ord = [], tot = [];
        for (let k = 1; k <= n; k++) {
          const q = xmax * k / n;
          hold.push({ x: q, y: p.H * q / 2 }); ord.push({ x: q, y: p.D * p.S / q }); tot.push({ x: q, y: r.tc(q) });
        }
        return {
          datasets: [
            { label: 'Costo total', data: tot, color: 'accent', width: 2.75 },
            { label: 'Costo de mantener', data: hold, color: 'teal', dash: 'long' },
            { label: 'Costo de pedir', data: ord, color: 'orange', dash: 'dot' },
            { label: 'Q* óptimo', data: [{ x: r.Q, y: r.TC }], color: 'accent', points: true, labels: [`Q* = ${fmt(r.Q, 1)}`], noTable: true },
            { label: 'Lote a comparar', data: [{ x: r.Qc, y: r.TCc }], color: 'orange', points: true, labels: [`Qc = ${fmt(r.Qc)}`], labelPos: 'below', noTable: true },
          ],
          x: { title: 'Tamaño del lote Q (u)', min: 0, max: xmax }, y: { title: 'Costo anual ($)', min: 0, max: 2.2 * r.TC },
        };
      },
      aria(r) {
        return `El costo total es mínimo en Q* = ${fmt(r.Q, 1)} unidades (${money(r.TC)} al año), donde el costo de mantener iguala al de pedir. Pedir lotes de ${fmt(r.Qc)} cuesta ${fmt(r.penalty * 100, 1)}% más.`;
      },
    },
    {
      id: 'sierra', title: 'Inventario durante el año', xLabel: 'Día',
      build(r, p, t) {
        const pts = r.saw.xs.map((x, i) => ({ x, y: r.saw.ys[i] }));
        return {
          datasets: [
            { label: `Inventario con lotes de ${fmt(r.Qc)}`, data: upTo(pts, t, true), color: 'accent' },
            { label: 'Punto de reorden', data: [{ x: 0, y: r.ROP }, { x: DAYS, y: r.ROP }], color: 'ref', dash: 'ref' },
          ],
          x: { title: 'Día', min: 0, max: DAYS }, y: { title: 'Inventario (u)', min: 0, max: Math.ceil(r.Qc * 1.1) },
        };
      },
      aria(r, p) {
        const cyc = DAYS * r.Qc / p.D;
        return `Con lotes de ${fmt(r.Qc)} unidades el inventario baja de ${fmt(r.Qc)} a cero cada ${fmt(cyc, 1)} días: ${fmt(Math.floor(DAYS / cyc))} ciclos completos en el año. Se pide cuando quedan ${fmt(r.ROP, 1)} unidades.`;
      },
    },
  ],

  formulas: [
    { label: 'Lote económico', tex: 'Q^* = \\sqrt{\\frac{2DS}{H}}' },
    { label: 'Costo total anual', tex: 'CT(Q) = \\frac{D}{Q}S + \\frac{Q}{2}H' },
    { label: 'Punto de reorden', tex: 'ROP = \\frac{D}{365}L' },
  ],

  cards: {
    que: 'El modelo clásico de Harris-Wilson: un artículo con demanda constante, reposición instantánea por lotes y sin faltantes. Cada pedido tiene un costo fijo y cada unidad almacenada un costo por año; el lote óptimo minimiza la suma de ambos.',
    parametros: 'Demanda anual D, costo por pedido S, costo de mantener una unidad un año H, tiempo de entrega L (solo mueve el punto de reorden) y un lote alternativo Qc para comparar contra el óptimo.',
    efectos: 'Q* crece con la raíz de la demanda y del costo de pedir, y baja con el costo de mantener: duplicar la demanda no duplica el lote. La curva de costo total es plana cerca del mínimo; un lote 25% mayor que Q* cuesta solo 2.5% más.',
    utilidad: 'Fijar tamaños de compra o de corrida de producción, negociar mínimos con proveedores, evaluar si conviene reducir el costo de preparación (SMED) y justificar cuánto capital inmovilizar en inventario.',
  },
};
