// 06 · Efecto látigo. Modelo portado sin cambios de docs/sims-reference.js.
import { mulberry32, normal } from '../lib/random.js';
import { mean, variance } from '../lib/stats.js';

export const PARAMS = [
  { key: 'L', label: 'Tiempo de reposición', min: 1, max: 8, step: 1, default: 2, unit: 'periodos', help: 'Periodos entre pedir y recibir; cada eslabón cubre L periodos de pronóstico.' },
  { key: 'p', label: 'Periodos del promedio móvil', min: 1, max: 16, step: 1, default: 4, unit: 'periodos', help: 'Cuántos periodos promedia cada eslabón para pronosticar; más periodos suavizan.' },
  { key: 'dMean', label: 'Demanda promedio del cliente', min: 20, max: 300, step: 5, default: 100, unit: 'u', help: 'Media de la demanda del consumidor final por periodo.' },
  { key: 'dSd', label: 'Desviación del cliente', min: 1, max: 40, step: 1, default: 10, unit: 'u', help: 'Variabilidad de la demanda del consumidor final.' },
  { key: 'periods', label: 'Periodos simulados', min: 40, max: 300, step: 10, default: 100, unit: '', help: 'Longitud de la corrida.' },
  { key: 'clip', label: 'Sin pedidos negativos', type: 'boolean', default: true, unit: '', help: 'Si está marcada, un eslabón no puede devolver mercancía (q ≥ 0).' },
  { key: 'seed', label: 'Semilla', type: 'seed', min: 1, max: 999999, step: 1, default: 42, unit: '', help: 'Misma semilla, misma demanda del cliente.' },
];

export const STAGES = ['Minorista', 'Mayorista', 'Distribuidor', 'Fábrica'];

export function bullwhip(p) {
  const rng = mulberry32(p.seed); const D = [];
  for (let t = 0; t < p.periods; t++) D.push(p.dMean + p.dSd * normal(rng));
  const stages = []; let input = D;
  for (let k = 0; k < 4; k++) {
    const q = []; let prevS = null;
    for (let t = 0; t < input.length; t++) {
      const w = input.slice(Math.max(0, t - p.p + 1), t + 1); const S = p.L * mean(w);
      if (prevS === null) prevS = S;
      let qt = input[t] + (S - prevS); prevS = S; if (p.clip) qt = Math.max(0, qt); q.push(qt);
    }
    stages.push(q); input = q;
  }
  const warm = Math.min(20, Math.floor(p.periods / 4)); const vD = variance(D.slice(warm));
  const ratios = stages.map(q => variance(q.slice(warm)) / vD);
  const bound = 1 + 2 * p.L / p.p + 2 * p.L * p.L / (p.p * p.p);
  return { D, stages, ratios, bound, warm };
}

export function run(params) { return bullwhip(params); }
