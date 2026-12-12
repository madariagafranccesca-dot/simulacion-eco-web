import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, normal, expo, poisson } from '../public/js/lib/random.js';
import { invNorm, mean, variance, factorial } from '../public/js/lib/stats.js';
import { fmt, money, pct } from '../public/js/lib/format.js';
import { clampParams, clampValue, defaults, diffFromDefaults } from '../public/js/lib/params.js';
import { round } from './helpers.js';

test('T1 · mulberry32(42): tres primeras llamadas', () => {
  const rng = mulberry32(42);
  round(rng(), 0.6011037519, 10);
  round(rng(), 0.4482905590, 10);
  round(rng(), 0.8524657935, 10);
});

test('T2 · invNorm (Acklam)', () => {
  round(invNorm(0.95), 1.644854, 6);
  round(invNorm(0.90), 1.281552, 6);
  round(invNorm(0.99), 2.326348, 6);
});

test('distribuciones: misma semilla, mismos valores; rangos válidos', () => {
  const a = mulberry32(7), b = mulberry32(7);
  for (let k = 0; k < 50; k++) assert.equal(normal(a), normal(b));
  const r = mulberry32(3);
  for (let k = 0; k < 200; k++) { assert.ok(expo(r, 2) >= 0); assert.ok(Number.isInteger(poisson(r, 3))); }
});

test('stats: mean, variance (n − 1), factorial', () => {
  assert.equal(mean([1, 2, 3, 4]), 2.5);
  assert.equal(variance([1, 2, 3, 4]), 5 / 3);
  assert.equal(variance([5]), 0);
  assert.equal(factorial(5), 120);
  assert.equal(factorial(0), 1);
});

test('format es-MX', () => {
  assert.equal(fmt(1200.5, 1), '1,200.5');
  assert.equal(fmt(Infinity), '—');
  assert.equal(money(489.898), '$489.90');
  assert.equal(pct(0.020620726, 1), '2.1%');
});

test('params: clamp al rango, paso, booleanos, selects y diferencias', () => {
  const defs = [
    { key: 'D', min: 100, max: 10000, step: 50, default: 1200 },
    { key: 'H', min: 0.25, max: 20, step: 0.25, default: 2 },
    { key: 'm', type: 'select', default: 12, options: [{ value: 1 }, { value: 12 }, { value: 0 }] },
    { key: 'clip', type: 'boolean', default: true },
    { key: 'seed', type: 'seed', min: 1, max: 999999, step: 1, default: 42 },
  ];
  assert.deepEqual(clampParams(defs, { D: '99999', H: '0.3', m: '0', clip: '0', seed: '7.6' }), { D: 10000, H: 0.25, m: 0, clip: false, seed: 8 });
  assert.equal(clampValue(defs[0], 'abc'), 1200);
  assert.equal(clampValue(defs[2], '5'), 12);
  assert.deepEqual(diffFromDefaults(defs, { ...defaults(defs), D: 2400 }), { D: 2400 });
});
