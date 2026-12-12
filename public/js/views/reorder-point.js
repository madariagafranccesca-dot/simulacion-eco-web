import { PARAMS, run } from '../sims/reorder-point.js';
import { summarizeUntil } from '../sims/inventory.js';
import { fmt, pct } from '../lib/format.js';

const days = (n) => `${fmt(n)} ${n === 1 ? 'día' : 'días'}`;

export default {
  route: 'punto-reorden', num: '04', component: 'simReorder',
  title: 'Punto de reorden con demanda variable', short: 'Punto de reorden',
  lead: 'Calcula el inventario de seguridad para un nivel de servicio y simula día a día una política (Q, ROP) con demanda aleatoria y ventas perdidas.',
  PARAMS, unit: 'Día',
  compute: p => run(p),
  horizon: p => p.days,

  kpis(r, p, t) {
    const s = summarizeUntil(r, r.demand, t);
    return [
      { label: 'Factor z', value: fmt(r.z, 3), note: `Φ⁻¹(${fmt(p.service, 1)}%)` },
      { label: 'Inventario de seguridad SS', value: fmt(r.SS, 2) + ' u', note: 'z · σd · √L' },
      { label: 'Punto de reorden ROP', value: fmt(r.ROP, 1) + ' u', note: `${fmt(p.dMean)} · ${fmt(p.L)} + SS` },
      { label: 'Tasa de surtido', value: pct(s.fill, 2), tone: s.fill < p.service / 100 ? 'warn' : 'ok', note: `${fmt(s.lost)} u perdidas de ${fmt(s.total)}` },
      { label: 'Días con faltante', value: fmt(s.stockDays), tone: s.stockDays > 0 ? 'warn' : 'ok', note: `Hasta el día ${fmt(t)}` },
      { label: 'Inventario promedio', value: fmt(s.avg, 2) + ' u', note: 'Disponible al cierre del día' },
      { label: 'Pedidos emitidos', value: fmt(s.orders), note: `Lotes de ${fmt(p.Q)} u` },
    ];
  },

  charts: [
    {
      id: 'inventario', title: 'Inventario disponible por día', xLabel: 'Día', decimals: 1,
      build(r, p, t) {
        const lvl = r.level.slice(0, t).map((y, x) => ({ x, y }));
        const ymax = Math.max(...r.level, r.ROP) * 1.1;
        return {
          datasets: [
            { label: 'Inventario disponible', data: lvl, color: 'accent', stepped: true },
            { label: 'Punto de reorden', data: [{ x: 0, y: r.ROP }, { x: p.days - 1, y: r.ROP }], color: 'orange', dash: 'long', width: 1.75 },
            { label: 'Inventario de seguridad', data: [{ x: 0, y: r.SS }, { x: p.days - 1, y: r.SS }], color: 'purple', dash: 'dot', width: 1.75 },
          ],
          x: { title: 'Día', min: 0, max: p.days - 1 }, y: { title: 'Unidades', min: 0, max: Math.ceil(ymax) },
        };
      },
      aria(r, p) {
        return `En ${days(p.days)} el inventario se agotó en ${days(r.stockDays)} y se perdieron ${fmt(r.lost)} unidades: tasa de surtido de ${pct(r.fill, 2)}. Se pide cuando el inventario baja de ${fmt(r.ROP, 1)} unidades.`;
      },
    },
    {
      id: 'demanda', title: 'Demanda diaria simulada', xLabel: 'Día',
      build(r, p, t) {
        return {
          datasets: [
            { label: 'Demanda del día', data: r.demand.slice(0, t).map((y, x) => ({ x, y })), color: 'teal', width: 1.5 },
            { label: 'Demanda promedio', data: [{ x: 0, y: p.dMean }, { x: p.days - 1, y: p.dMean }], color: 'ref', dash: 'ref' },
          ],
          x: { title: 'Día', min: 0, max: p.days - 1 }, y: { title: 'Unidades', min: 0, max: Math.ceil(Math.max(...r.demand, p.dMean) * 1.1) },
        };
      },
      aria(r, p) {
        return `La demanda varía alrededor de ${fmt(p.dMean)} unidades por día con desviación de ${fmt(p.dSd, 1)}; la semilla ${p.seed} reproduce siempre la misma serie.`;
      },
    },
  ],

  formulas: [
    { label: 'Inventario de seguridad', tex: 'SS = z\\,\\sigma_d\\sqrt{L}' },
    { label: 'Punto de reorden', tex: 'ROP = \\bar d\\,L + SS' },
    { label: 'Factor de servicio', tex: 'z = \\Phi^{-1}(NS)' },
  ],

  cards: {
    que: 'Una política de revisión continua: cada día se revisa la posición de inventario (disponible más en tránsito) y, si baja del punto de reorden, se pide un lote fijo Q que llega L días después. La demanda diaria es aleatoria y lo que no se surte se pierde.',
    parametros: 'Demanda diaria promedio y su desviación estándar, tiempo de entrega, nivel de servicio deseado (probabilidad de no agotarse durante la entrega), tamaño de lote, horizonte simulado y la semilla del generador aleatorio.',
    efectos: 'Subir el nivel de servicio aumenta z y el inventario de seguridad cada vez más rápido: de 95% a 99% cuesta mucho más que de 90% a 95%. Más variabilidad o entregas más largas exigen más seguridad. Con σd = 0 no hace falta inventario de seguridad y no hay faltantes.',
    utilidad: 'Fijar puntos de reorden en un ERP, decidir cuánto inventario de seguridad cargar por artículo según su importancia, estimar el costo de un proveedor más lento y explicar por qué el nivel de servicio por ciclo no es lo mismo que la tasa de surtido.',
  },
};
