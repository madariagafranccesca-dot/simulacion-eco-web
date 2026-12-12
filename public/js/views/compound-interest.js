import { PARAMS, run } from '../sims/compound-interest.js';
import { fmt, money, pct } from '../lib/format.js';

export default {
  route: 'interes-compuesto', num: '02', component: 'simCompound',
  title: 'Interés compuesto y decisiones financieras', short: 'Interés compuesto',
  lead: 'Compara dos tasas, cambia la frecuencia de capitalización y descuenta la inflación para ver cuánto vale realmente un ahorro con aportes periódicos.',
  PARAMS, unit: 'Año',
  compute: p => run(p),
  horizon: p => p.years,

  kpis(r, p, t) {
    const y = Math.min(t, p.years);
    const adv = r.A[y] - r.B[y];
    return [
      { label: 'Valor futuro A', value: money(r.A[y]), note: `Al año ${y} con ${fmt(p.rate, 2)}%` },
      { label: 'Intereses ganados', value: money(r.A[y] - r.contrib[y]), note: `Aportado: ${money(r.contrib[y])}` },
      { label: 'Tasa efectiva anual (TEA)', value: pct(r.ear, 3), note: p.m === 0 ? 'Capitalización continua' : `Capitaliza ${p.m} veces al año` },
      { label: 'Poder adquisitivo final', value: money(r.real[y]), note: `En pesos de hoy, inflación ${fmt(p.inflation, 2)}%`, tone: r.real[y] < r.contrib[y] ? 'warn' : '' },
      { label: 'Ventaja A − B', value: (adv < 0 ? '−' : '') + money(Math.abs(adv)), tone: adv < 0 ? 'warn' : 'ok', note: `B al ${fmt(p.rateB, 2)}%: ${money(r.B[y])}` },
      { label: 'Años para duplicar', value: isFinite(r.double) ? fmt(r.double, 2) + ' años' : '—', note: 'ln 2 / ln(1 + TEA), sin aportes' },
    ];
  },

  charts: [
    {
      id: 'saldo', title: 'Crecimiento del saldo', xLabel: 'Año',
      build(r, p, t) {
        const y = Math.min(t, p.years);
        const s = arr => r.years.slice(0, y + 1).map((x, i) => ({ x, y: arr[i] }));
        const ymax = Math.max(...r.A, ...r.B, ...r.contrib);
        return {
          datasets: [
            { label: `Opción A (${fmt(p.rate, 2)}%)`, data: s(r.A), color: 'accent' },
            { label: `Opción B (${fmt(p.rateB, 2)}%)`, data: s(r.B), color: 'teal', dash: 'long' },
            { label: 'Total aportado', data: s(r.contrib), color: 'ref', dash: 'ref' },
            { label: 'Valor real de A', data: s(r.real), color: 'purple', dash: 'dot' },
          ],
          x: { title: 'Año', min: 0, max: p.years }, y: { title: 'Saldo ($)', min: 0, max: ymax * 1.05 },
        };
      },
      aria(r, p) {
        return `En ${p.years} años la opción A llega a ${money(r.FV)} y la B a ${money(r.FVB)}; descontando la inflación, A equivale a ${money(r.realFV)} de hoy. Se aportaron ${money(r.paid)}.`;
      },
    },
  ],

  formulas: [
    { label: 'Valor futuro con aportes', tex: 'VF = VP\\left(1+\\frac{r}{m}\\right)^{mn} + PMT\\,\\frac{\\left(1+\\frac{r}{m}\\right)^{mn}-1}{r/m}' },
    { label: 'Capitalización continua', tex: 'VF = VP\\,e^{rn}' },
    { label: 'Tasa efectiva anual', tex: 'TEA = \\left(1+\\frac{r}{m}\\right)^{m} - 1' },
  ],

  cards: {
    que: 'El crecimiento de un capital que gana intereses sobre intereses, con un aporte fijo en cada periodo de capitalización. Compara dos tasas (A y B) con las mismas condiciones y calcula cuánto vale el saldo final en pesos de hoy.',
    parametros: 'Capital inicial, tasa nominal anual, frecuencia de capitalización (de anual a continua), plazo en años, aporte por periodo, tasa de una alternativa B e inflación anual esperada.',
    efectos: 'Capitalizar más seguido sube la tasa efectiva, aunque con rendimientos decrecientes: de mensual a continua la diferencia es pequeña. Un punto más de tasa pesa más mientras más largo es el plazo. Si la inflación supera la tasa, el saldo crece en pesos pero pierde poder de compra.',
    utilidad: 'Comparar instrumentos de ahorro o crédito por su TEA y no por la tasa nominal, planear fondos de retiro o de reposición de equipo, evaluar el costo de oportunidad de una inversión y explicar a clientes por qué empezar a ahorrar antes vale más que aportar más tarde.',
  },
};
