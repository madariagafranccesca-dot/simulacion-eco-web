import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, PARAMS } from '../public/js/sims/beer-game.js';
import { defaults } from '../public/js/lib/params.js';
import { round } from './helpers.js';

test('T21 · semilla 42: amplificación creciente y costo total', () => {
  const r = run(defaults(PARAMS));
  [6.32, 23.74, 52.04, 74.26].forEach((v, k) => round(r.ratios[k], v, 2));
  for (let k = 1; k < 4; k++) assert.ok(r.ratios[k] > r.ratios[k - 1]);
  assert.ok(r.ratios[0] > 1);
  assert.equal(r.total, 3623.5);
  assert.ok(Math.max(...r.orders[3]) > 8);
});

test('T22 · β = 1 reduce el látigo y el costo', () => {
  const r = run({ ...defaults(PARAMS), beta: 1 });
  round(r.ratios[3], 4.82, 2);
  assert.ok(r.ratios[3] < 74.26 && r.ratios[3] < 5);
  assert.equal(r.total, 1818.5);
});

test('T23 · determinismo', () => {
  const p = defaults(PARAMS);
  assert.deepEqual(run(p), run(p));
  assert.notDeepEqual(run(p).demand, run({ ...p, seed: 43 }).demand);
});

test('modo jugador: los pedidos tecleados reemplazan los del minorista', () => {
  const r = run(defaults(PARAMS), [0, 10, 3]);
  assert.deepEqual(r.orders[0].slice(0, 3), [0, 10, 3]);
});
