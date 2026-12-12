// 05 · Sistemas de revisión: continua (Q, ROP) vs. periódica (T, S) con la misma serie de demanda.
import { demandSeries, simInventory } from './inventory.js';
import { PARAMS as RP } from './reorder-point.js';

const T = { key: 'T', label: 'Periodo de revisión', min: 1, max: 30, step: 1, default: 7, unit: 'días', help: 'Cada cuántos días se revisa el inventario en la política periódica.' };

// Mismos parámetros que 04 más T (antes de la semilla).
export const PARAMS = [...RP.slice(0, -1), T, RP[RP.length - 1]];

export function run(p) {
  const demand = demandSeries(p);
  return { demand, continuous: simInventory(p, 'continuous', demand), periodic: simInventory(p, 'periodic', demand) };
}
