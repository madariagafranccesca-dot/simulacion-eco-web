import { PARAMS, run, PERIODS } from '../sims/supply-demand.js';
import { fmt, money } from '../lib/format.js';
import { upTo } from '../ui/chart.js';

export default {
  route: 'oferta-demanda', num: '01', component: 'simSupplyDemand',
  title: 'Oferta y demanda', short: 'Oferta y demanda',
  lead: 'Encuentra el precio y la cantidad de equilibrio, mide los excedentes y observa qué pasa con un impuesto, un precio máximo o productores que ajustan con rezago.',
  PARAMS, unit: 'Periodo',
  compute: p => run(p),
  horizon: () => PERIODS,

  kpis(r, p, t) {
    const last = {
      label: 'Telaraña', value: r.stable ? 'Converge' : 'Oscila', tone: r.stable ? 'ok' : 'warn',
      note: `Periodo ${t}: ${money(r.cobweb[Math.min(t, PERIODS)])}`,
    };
    return [
      { label: 'Precio de equilibrio P*', value: money(r.P), note: p.tax > 0 ? `El productor recibe ${money(r.Ps)}` : 'Precio que paga el consumidor' },
      { label: 'Cantidad de equilibrio Q*', value: fmt(r.Q, 1) + ' u', note: p.tax > 0 ? `Sin impuesto: ${fmt(r.Q0, 1)} u` : 'Unidades intercambiadas' },
      { label: 'Excedente del consumidor', value: money(r.CS), note: '½ · Q* · (a/b − P*)' },
      { label: 'Excedente del productor', value: money(r.PS), note: '½ · Q* · (Ps + c/d)' },
      { label: 'Recaudación · pérdida irrecuperable', value: `${money(r.tax)} · ${money(r.DWL)}`, tone: r.DWL > 0 ? 'warn' : '', note: p.tax > 0 ? 'La pérdida es el triángulo que nadie gana' : 'Sin impuesto no hay distorsión' },
      r.shortage > 0
        ? { label: 'Escasez con precio máximo', value: fmt(r.shortage, 1) + ' u', tone: 'warn', note: `Qd − Qs a ${money(p.ceiling)}` }
        : last,
    ];
  },

  charts: [
    {
      id: 'curvas', title: 'Curvas de oferta y demanda', xLabel: 'Cantidad (u)',
      build(r, p) {
        const a = p.a, b = p.b, c = p.c, d = p.d, t = p.tax;
        const ymax = Math.ceil(a / b / 5) * 5;
        const supply = tax => [{ x: 0, y: -c / d + tax }, { x: a, y: (a - c) / d + tax }];
        const ds = [
          { label: 'Demanda', data: [{ x: 0, y: a / b }, { x: a, y: 0 }], color: 'accent' },
          { label: t > 0 ? 'Oferta con impuesto' : 'Oferta', data: supply(t), color: 'orange', dash: 'long' },
        ];
        if (t > 0) ds.push({ label: 'Oferta sin impuesto', data: supply(0), color: 'ref', dash: 'ref' });
        if (p.ceiling > 0) ds.push({ label: 'Precio máximo', data: [{ x: 0, y: p.ceiling }, { x: a, y: p.ceiling }], color: 'warn', dash: 'dashdot' });
        ds.push({ label: 'Equilibrio', data: [{ x: r.Q, y: r.P }], color: 'ink', points: true, labels: [`E (${fmt(r.Q, 1)}, ${money(r.P)})`] });
        return { datasets: ds, x: { title: 'Cantidad (u)', min: 0, max: a }, y: { title: 'Precio ($)', min: 0, max: ymax } };
      },
      aria(r, p) {
        let s = `Las curvas se cruzan en P* = ${money(r.P)} y Q* = ${fmt(r.Q, 1)} unidades.`;
        if (p.tax > 0) s += ` El impuesto de ${money(p.tax)} desplaza la oferta hacia arriba: el consumidor paga ${money(r.P)} y el productor recibe ${money(r.Ps)}.`;
        if (r.shortage > 0) s += ` Con precio máximo de ${money(p.ceiling)} faltan ${fmt(r.shortage, 1)} unidades.`;
        return s;
      },
    },
    {
      id: 'telarana', title: 'Dinámica de ajuste del precio', xLabel: 'Periodo',
      build(r, p, t) {
        const pts = r.cobweb.map((y, x) => ({ x, y }));
        const ymax = Math.max(...r.cobweb, r.P) * 1.1 || 1;
        return {
          datasets: [
            { label: 'Precio P_t', data: upTo(pts, t), color: 'accent' },
            { label: 'P* de equilibrio', data: [{ x: 0, y: r.P }, { x: PERIODS, y: r.P }], color: 'ref', dash: 'ref' },
          ],
          x: { title: 'Periodo', min: 0, max: PERIODS }, y: { title: 'Precio ($)', min: 0, max: Math.ceil(ymax) },
        };
      },
      aria(r, p) {
        return r.stable
          ? `El precio parte de ${money(p.P0)} y converge a P* = ${money(r.P)} porque la oferta es menos sensible que la demanda (d < b).`
          : `El precio parte de ${money(p.P0)} y oscila sin acercarse a P* = ${money(r.P)} porque d ≥ b.`;
      },
    },
  ],

  formulas: [
    { label: 'Demanda', tex: 'Q_d = a - bP' },
    { label: 'Oferta con impuesto t', tex: 'Q_s = c + d(P - t)' },
    { label: 'Precio de equilibrio', tex: 'P^* = \\frac{a - c + dt}{b + d}' },
    { label: 'Telaraña', tex: 'P_{t+1} = \\frac{a - Q_{s,t}}{b}' },
  ],

  cards: {
    que: 'Un mercado competitivo con demanda y oferta lineales. Calcula el punto donde la cantidad que quieren comprar los consumidores es igual a la que quieren vender los productores, y el bienestar de cada lado. La telaraña muestra cómo llega (o no) el precio a ese punto cuando los productores deciden cuánto ofrecer con el precio del periodo anterior.',
    parametros: 'a y b describen la demanda (cuánto se compra a precio cero y cuánto cae por cada peso); c y d describen la oferta. El impuesto t se cobra por unidad al productor. El precio máximo es un tope legal y el precio inicial arranca la dinámica de ajuste.',
    efectos: 'Un impuesto sube el precio al consumidor, baja el que recibe el productor y reduce la cantidad; la recaudación no compensa toda la pérdida de excedentes (pérdida irrecuperable). Un precio máximo por debajo de P* genera escasez. Si la oferta reacciona más que la demanda (d ≥ b), la telaraña oscila.',
    utilidad: 'Sirve para anticipar el efecto de impuestos, subsidios y controles de precio sobre ventas y márgenes, para estimar cuánto del impuesto se traslada al cliente y para entender ciclos de precios en mercados con producción rezagada (agricultura, vivienda, materias primas).',
  },
};
