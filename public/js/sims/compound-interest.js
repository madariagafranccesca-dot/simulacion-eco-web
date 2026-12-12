// 02 · Interés compuesto y decisiones financieras. Modelo portado sin cambios de docs/sims-reference.js.

export const PARAMS = [
  { key: 'pv', label: 'Capital inicial', min: 0, max: 100000, step: 500, default: 10000, unit: '$', help: 'Monto que se invierte hoy (valor presente).' },
  { key: 'rate', label: 'Tasa nominal anual', min: 0, max: 30, step: 0.25, default: 8, unit: '%', help: 'Tasa anual pactada antes de considerar la capitalización.' },
  {
    key: 'm', label: 'Capitalización', type: 'select', default: 12, unit: 'veces/año', help: 'Cuántas veces al año se suman los intereses al saldo.',
    options: [
      { value: 1, label: 'Anual (1)' }, { value: 2, label: 'Semestral (2)' }, { value: 4, label: 'Trimestral (4)' },
      { value: 12, label: 'Mensual (12)' }, { value: 365, label: 'Diaria (365)' }, { value: 0, label: 'Continua' },
    ],
  },
  { key: 'years', label: 'Plazo', min: 1, max: 40, step: 1, default: 10, unit: 'años', help: 'Número de años que se mantiene la inversión.' },
  { key: 'pmt', label: 'Aporte por periodo', min: 0, max: 2000, step: 10, default: 100, unit: '$', help: 'Depósito al final de cada periodo de capitalización (mensual si es continua).' },
  { key: 'rateB', label: 'Tasa de la opción B', min: 0, max: 30, step: 0.25, default: 5, unit: '%', help: 'Tasa de una alternativa con la misma capitalización y aportes, para comparar.' },
  { key: 'inflation', label: 'Inflación anual', min: 0, max: 15, step: 0.25, default: 4, unit: '%', help: 'Pérdida anual de poder adquisitivo; deflacta el saldo de la opción A.' },
];

export function compound(p) {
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

export function run(params) { return compound(params); }
