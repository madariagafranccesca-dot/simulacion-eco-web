import { PARAMS, run } from '../sims/queues.js';
import { fmt, pct } from '../lib/format.js';
import { upTo } from '../ui/chart.js';
import { createQueueLane } from '../ui/anim/queue-lane.js';

let lane = null;
const min = h => isFinite(h) ? fmt(h * 60, 1) + ' min' : '∞';
const num = (x, d = 2) => isFinite(x) ? fmt(x, d) : '∞';

/** Clientes en el sistema en la hora t (serie muestreada en 200 intervalos). */
function stateAt(r, p, t) {
  const s = r.sim.series;
  const k = Math.min(s.n.length - 1, Math.max(0, Math.floor(t / (p.hours / 200) + 1e-9)));
  const n = s.n[k];
  return { n, busy: Math.min(n, p.c), queue: Math.max(0, n - p.c) };
}

const view = {
  route: 'colas', num: '08', component: 'simQueues',
  title: 'Teoría de colas y cuellos de botella', short: 'Colas',
  lead: 'Compara el modelo M/M/c con una simulación por eventos discretos y encuentra el cuello de botella de una línea de tres estaciones en serie.',
  PARAMS, unit: 'Hora',
  compute: p => run(p),
  horizon: p => p.hours,

  mixin() {
    return {
      get laneText() {
        this.rev;
        const r = this.result; if (!r) return '';
        const s = stateAt(r, this.params, this.t);
        return `Hora ${fmt(this.t)}: ${fmt(s.n)} ${s.n === 1 ? 'cliente' : 'clientes'} en el sistema: ${fmt(s.busy)} en servicio y ${fmt(s.queue)} en fila; ${fmt(this.params.c - s.busy)} ${this.params.c - s.busy === 1 ? 'servidor libre' : 'servidores libres'}.`;
      },
      get lineKpis() { this.rev; return this.result ? view.lineKpis(this.result, this.params) : []; },
      get stations() {
        this.rev;
        const r = this.result; if (!r) return [];
        return r.line.rows.map((row, i) => ({
          name: row.name, mu: this.params['mu' + (i + 1)], util: row.util, L: row.L, W: row.W,
          bottleneck: i === r.line.bottleneck, stable: row.stable,
          width: Math.min(100, row.util * 100),
        }));
      },
      mountLane(el) {
        lane = createQueueLane(el);
        view.onDraw(this.result, this.params, this.t);
      },
    };
  },

  onDraw(r, p, t) {
    if (!lane || !r) return;
    const s = stateAt(r, p, t);
    lane.update({ c: p.c, n: s.n });
  },

  kpis(r, p) {
    const m = r.mm, bad = !m.stable;
    return [
      { label: 'Utilización ρ', value: fmt(m.rho, 3), tone: bad ? 'warn' : m.rho > 0.85 ? 'warn' : 'ok', note: bad ? 'Inestable: λ ≥ cμ, la fila crece sin límite' : 'λ / (c · μ)' },
      { label: 'Clientes en el sistema L', value: bad ? 'Inestable' : num(m.L), tone: bad ? 'warn' : '', note: 'Promedio teórico' },
      { label: 'Clientes en fila Lq', value: bad ? '∞' : num(m.Lq), tone: bad ? 'warn' : '', note: 'Promedio teórico' },
      { label: 'Tiempo en el sistema W', value: min(m.W), tone: bad ? 'warn' : '', note: 'Espera + servicio' },
      { label: 'Espera en fila Wq', value: min(m.Wq), tone: bad ? 'warn' : '', note: 'Antes de ser atendido' },
      { label: 'Probabilidad de esperar', value: pct(m.Pw, 1), note: p.c > 1 ? 'Erlang C' : 'Igual a ρ en M/M/1' },
      { label: 'L simulado', value: fmt(r.sim.Lsim, 2), note: `Promedio en ${fmt(p.hours)} h, semilla ${p.seed}` },
      { label: 'Fila máxima simulada', value: fmt(r.sim.maxQ) + ' clientes', note: `Al final: ${fmt(r.sim.inSystem)} en el sistema` },
    ];
  },

  lineKpis(r) {
    const l = r.line;
    return [
      { label: 'Capacidad de la línea', value: fmt(l.cap, 1) + ' u/h', note: 'La de la estación más lenta' },
      { label: 'Producción (throughput)', value: fmt(l.thr, 1) + ' u/h', tone: l.stable ? '' : 'warn', note: l.stable ? 'mín(λ, capacidad)' : 'Llegan más unidades de las que la línea procesa' },
      { label: 'Trabajo en proceso (WIP)', value: l.stable ? fmt(l.Ltot, 2) + ' u' : '∞', tone: l.stable ? '' : 'warn', note: 'Σ L de las estaciones' },
      { label: 'Tiempo de ciclo', value: l.stable ? min(l.Wtot) : '∞', tone: l.stable ? '' : 'warn', note: l.stable ? `${fmt(l.Wtot, 2)} h · Σ W de las estaciones` : 'Alguna estación es inestable' },
    ];
  },

  charts: [
    {
      id: 'sistema', title: 'Clientes en el sistema', xLabel: 'Hora', decimals: 2,
      build(r, p, t) {
        const pts = r.sim.series.t.map((x, i) => ({ x, y: r.sim.series.n[i] }));
        const ds = [{ label: 'Simulado', data: upTo(pts, t), color: 'accent', stepped: true }];
        if (r.mm.stable) ds.push({ label: 'L teórico', data: [{ x: 0, y: r.mm.L }, { x: p.hours, y: r.mm.L }], color: 'ref', dash: 'ref' });
        const hi = Math.max(...r.sim.series.n, r.mm.stable ? r.mm.L : 0, 1);
        return { datasets: ds, x: { title: 'Hora', min: 0, max: p.hours }, y: { title: 'Clientes', min: 0, max: Math.ceil(hi * 1.1) } };
      },
      aria(r) {
        return r.mm.stable
          ? `La simulación promedia ${fmt(r.sim.Lsim, 2)} clientes en el sistema; el modelo M/M/c predice L = ${fmt(r.mm.L, 2)}. Las rachas largas son normales con utilización de ${fmt(r.mm.rho * 100, 0)}%.`
          : `El sistema es inestable (ρ = ${fmt(r.mm.rho, 3)}): la cantidad de clientes crece con el tiempo y termina en ${fmt(r.sim.inSystem)}.`;
      },
    },
  ],

  formulas: [
    { label: 'Utilización', tex: '\\rho = \\frac{\\lambda}{c\\mu}' },
    { label: 'M/M/1: clientes en el sistema', tex: 'L = \\frac{\\rho}{1-\\rho}' },
    { label: 'M/M/1: clientes en fila', tex: 'L_q = \\frac{\\rho^2}{1-\\rho}' },
    { label: 'M/M/1: tiempo en el sistema', tex: 'W = \\frac{1}{\\mu-\\lambda}' },
    { label: 'Ley de Little', tex: 'L = \\lambda W' },
  ],

  cards: {
    que: 'Una fila con llegadas aleatorias (Poisson) atendida por c servidores con tiempos de servicio exponenciales, resuelta con fórmulas (M/M/c) y con una simulación por eventos discretos. Abajo, una línea de tres estaciones en serie por la que pasa cada unidad.',
    parametros: 'Tasa de llegadas λ y de servicio por servidor μ (por hora), número de servidores, horas simuladas y semilla. Para la línea: llegadas por hora y capacidad de cada estación.',
    efectos: 'La espera crece de forma explosiva cuando la utilización se acerca a 100%: de 80% a 90% la fila se duplica. Agregar un servidor reduce mucho la espera aunque la utilización siga alta. En la línea, la estación con mayor utilización limita la producción y concentra el inventario en proceso.',
    utilidad: 'Dimensionar cajas, centros de llamadas o ventanillas, decidir cuántos técnicos asignar a un servicio, priorizar inversiones en la estación cuello de botella y explicar por qué operar al 100% de capacidad dispara los tiempos de entrega.',
  },
};

export default view;
