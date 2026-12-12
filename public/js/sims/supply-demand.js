// 01 · Oferta y demanda. Modelo portado sin cambios de docs/sims-reference.js.

export const PARAMS = [
  { key: 'a', label: 'Demanda máxima', min: 40, max: 200, step: 1, default: 100, unit: 'unidades', help: 'Cantidad demandada cuando el precio es $0 (intercepto de la demanda).' },
  { key: 'b', label: 'Sensibilidad de la demanda', min: 0.5, max: 5, step: 0.1, default: 2, unit: 'u por $', help: 'Unidades que deja de comprar el mercado por cada $1 que sube el precio.' },
  { key: 'c', label: 'Intercepto de la oferta', min: -60, max: 40, step: 1, default: -20, unit: 'unidades', help: 'Cantidad ofrecida a precio $0; negativo significa que se necesita un precio mínimo para producir.' },
  { key: 'd', label: 'Sensibilidad de la oferta', min: 0.5, max: 5, step: 0.1, default: 1.5, unit: 'u por $', help: 'Unidades adicionales que ofrecen los productores por cada $1 que sube el precio.' },
  { key: 'tax', label: 'Impuesto por unidad', min: 0, max: 20, step: 0.5, default: 0, unit: '$', help: 'Impuesto específico que paga el productor por cada unidad vendida.' },
  { key: 'ceiling', label: 'Precio máximo (0 = sin control)', min: 0, max: 60, step: 1, default: 0, unit: '$', help: 'Tope legal al precio. Solo es efectivo si queda por debajo del equilibrio.' },
  { key: 'P0', label: 'Precio inicial de la telaraña', min: 0, max: 60, step: 1, default: 45, unit: '$', help: 'Precio del periodo 0 con el que los productores planean su oferta.' },
];

export const PERIODS = 20;

export function supplyDemand(p) {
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

export function run(params) {
  return supplyDemand({ ...params, floor: 0, periods: PERIODS });
}
