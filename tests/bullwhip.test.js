import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, PARAMS } from '../public/js/sims/bullwhip.js';
import { defaults } from '../public/js/lib/params.js';
import { close, round } from './helpers.js';

test('T18 · cota teórica con L = 2, p = 4', () => {
  close(run({ ...defaults(PARAMS), L: 2, p: 4 }).bound, 2.5);
});

test('T19 · ratios con valores por defecto, estrictamente crecientes', () => {
  const { ratios } = run(defaults(PARAMS));
  [2.603, 7.871, 25.975, 75.020].forEach((v, k) => round(ratios[k], v, 3));
  for (let k = 1; k < 4; k++) assert.ok(ratios[k] > ratios[k - 1]);
});

test('T20 · semilla 7, 5,000 periodos, sin clip → minorista ≈ 2.5 ± 0.1', () => {
  const { ratios } = run({ ...defaults(PARAMS), seed: 7, periods: 5000, clip: false });
  assert.ok(Math.abs(ratios[0] - 2.5) <= 0.1, `ratio ${ratios[0]}`);
});

test('sin clip aparecen pedidos negativos; p = 16 y L = 1 bajan la fábrica de ×4', () => {
  const r = run({ ...defaults(PARAMS), clip: false });
  assert.ok(r.stages.some(q => q.some(x => x < 0)));
  assert.ok(run({ ...defaults(PARAMS), p: 16, L: 1 }).ratios[3] < 4);
});
