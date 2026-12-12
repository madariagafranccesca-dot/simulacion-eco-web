import { PARAMS, run, STAGES } from '../sims/bullwhip.js';
import { variance } from '../lib/stats.js';
import { fmt } from '../lib/format.js';

/** Ratios Var(q)/Var(D) con los periodos simulados hasta t (sin calentamiento). Con t = N coincide con run(). */
export function ratiosUntil(r, t) {
  if (t - r.warm < 2) return [NaN, NaN, NaN, NaN];
  const vD = variance(r.D.slice(r.warm, t));
  return r.stages.map(q => variance(q.slice(r.warm, t)) / vD);
}

const times = x => isFinite(x) ? '×' + fmt(x, 2) : '—';

export default {
  route: 'efecto-latigo', num: '06', component: 'simBullwhip',
  title: 'Efecto látigo', short: 'Efecto látigo',
  lead: 'Observa cómo una variación pequeña en la demanda del cliente se amplifica eslabón tras eslabón cuando cada uno pronostica con promedios móviles y repone con política de nivel objetivo.',
  PARAMS, unit: 'Periodo',
  compute: p => run(p),
  horizon: p => p.periods,
  ratiosUntil,

  kpis(r, p, t) {
    const ratios = ratiosUntil(r, t);
    const sdF = t - r.warm >= 2 ? Math.sqrt(variance(r.stages[3].slice(r.warm, t))) : NaN;
    return [
      { label: 'Amplificación del minorista', value: times(ratios[0]), note: 'Var(pedidos) / Var(demanda)' },
      { label: 'Cota teórica por eslabón', value: times(r.bound), note: `Chen et al.; acumulada en la fábrica ×${fmt(Math.pow(r.bound, 4), 1)}` },
      { label: 'Amplificación en la fábrica', value: times(ratios[3]), tone: ratios[3] > 4 ? 'warn' : 'ok', note: 'Cuatro eslabones' },
      { label: 'Desviación de la fábrica', value: isFinite(sdF) ? fmt(sdF, 1) + ' u' : '—', note: `Contra ${fmt(p.dSd)} u del cliente` },
    ];
  },

  bars(r, t) {
    const ratios = ratiosUntil(r, t);
    const max = Math.log(1 + Math.max(...r.ratios, r.bound));
    return STAGES.map((name, i) => ({
      name, ratio: ratios[i],
      width: isFinite(ratios[i]) ? Math.max(1, Math.log(1 + ratios[i]) / max * 100) : 0,
    }));
  },

  charts: [
    {
      id: 'pedidos', title: 'Pedidos por eslabón', xLabel: 'Periodo', decimals: 1,
      build(r, p, t) {
        const s = arr => arr.slice(0, t).map((y, x) => ({ x, y }));
        const all = [r.D, ...r.stages].flat();
        const lo = Math.min(0, ...all), hi = Math.max(...all);
        const colors = ['accent', 'teal', 'orange', 'purple'], dashes = ['solid', 'long', 'dot', 'dashdot'];
        return {
          datasets: [
            { label: 'Demanda del cliente', data: s(r.D), color: 'ref', dash: 'ref', width: 1.75 },
            ...r.stages.map((q, i) => ({ label: STAGES[i], data: s(q), color: colors[i], dash: dashes[i], width: i === 0 ? 2.25 : 1.75 })),
          ],
          x: { title: 'Periodo', min: 0, max: p.periods - 1 }, y: { title: 'Unidades pedidas', min: Math.floor(lo), max: Math.ceil(hi * 1.05) },
        };
      },
      aria(r) {
        return `La varianza de los pedidos crece en cada eslabón: ×${fmt(r.ratios[0], 2)} en el minorista, ×${fmt(r.ratios[1], 2)} en el mayorista, ×${fmt(r.ratios[2], 2)} en el distribuidor y ×${fmt(r.ratios[3], 2)} en la fábrica, respecto a la demanda del cliente.`;
      },
    },
  ],

  formulas: [
    { label: 'Nivel objetivo', tex: 'S_t = L\\,\\hat F_t' },
    { label: 'Pedido', tex: 'q_t = D_t + (S_t - S_{t-1})' },
    { label: 'Cota inferior (Chen et al., 2000)', tex: '\\frac{Var(q)}{Var(D)} \\ge 1 + \\frac{2L}{p} + \\frac{2L^2}{p^2}' },
  ],

  cards: {
    que: 'Una cadena de cuatro eslabones (minorista, mayorista, distribuidor y fábrica). Cada uno pronostica la demanda que recibe con un promedio móvil de p periodos, fija un nivel objetivo para cubrir L periodos y pide lo que vendió más el ajuste de ese nivel.',
    parametros: 'Tiempo de reposición L, número de periodos del promedio móvil p, media y desviación de la demanda del consumidor final, número de periodos, si se permiten pedidos negativos (devoluciones) y la semilla.',
    efectos: 'Cada eslabón ve una demanda más variable que la anterior y la amplifica otra vez. Tiempos de reposición largos y pronósticos con pocos periodos aumentan el efecto; promediar más periodos lo reduce. Impedir pedidos negativos lo vuelve asimétrico.',
    utilidad: 'Explicar por qué los proveedores ven picos y caídas que no existen en el punto de venta, justificar compartir datos de venta (POS, VMI, CPFR), reducir tiempos de entrega y evitar promociones o lotes que distorsionan la señal de demanda.',
  },
};
