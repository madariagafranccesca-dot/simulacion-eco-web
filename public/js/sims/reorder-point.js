// 04 · Punto de reorden con demanda variable (revisión continua Q, ROP).
import { demandSeries, simInventory } from './inventory.js';

export const PARAMS = [
  { key: 'dMean', label: 'Demanda diaria promedio', min: 5, max: 60, step: 1, default: 20, unit: 'u/día', help: 'Media de la demanda de un día.' },
  { key: 'dSd', label: 'Desviación estándar diaria', min: 0, max: 20, step: 0.5, default: 8, unit: 'u/día', help: 'Variabilidad de la demanda diaria; con 0 la demanda es constante.' },
  { key: 'L', label: 'Tiempo de entrega', min: 1, max: 15, step: 1, default: 4, unit: 'días', help: 'Días que tarda en llegar un pedido.' },
  { key: 'service', label: 'Nivel de servicio', min: 50, max: 99.5, step: 0.5, default: 90, unit: '%', help: 'Probabilidad deseada de no quedarse sin inventario durante el tiempo de entrega.' },
  { key: 'Q', label: 'Cantidad por pedido', min: 20, max: 600, step: 10, default: 140, unit: 'u', help: 'Unidades que se piden cada vez que se alcanza el punto de reorden.' },
  { key: 'days', label: 'Horizonte', min: 30, max: 365, step: 5, default: 180, unit: 'días', help: 'Número de días simulados.' },
  { key: 'seed', label: 'Semilla', type: 'seed', min: 1, max: 999999, step: 1, default: 42, unit: '', help: 'Misma semilla, misma serie de demanda.' },
];

export function run(p) {
  const demand = demandSeries(p);
  return { demand, ...simInventory(p, 'continuous', demand) };
}
