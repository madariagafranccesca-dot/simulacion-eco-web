import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mmc, simQueue, serialLine, run, PARAMS } from '../public/js/sims/queues.js';
import { defaults } from '../public/js/lib/params.js';
import { close, round } from './helpers.js';

test('T24 · M/M/1 λ = 4, μ = 5', () => {
  const r = mmc(4, 5, 1);
  close(r.rho, 0.8); close(r.L, 4); close(r.Lq, 3.2); close(r.W, 1); close(r.Wq, 0.8); close(r.Pw, 0.8);
});

test('T25 · M/M/2 λ = 4, μ = 5', () => {
  const r = mmc(4, 5, 2);
  close(r.rho, 0.4); close(r.P0, 0.428571, 1e-6); close(r.Pw, 0.228571, 1e-6);
  close(r.Lq, 0.152381, 1e-6); close(r.L, 0.952381, 1e-6);
  round(r.Wq * 60, 2.3, 1);
});

test('T26 · M/M/3 λ = 10, μ = 4', () => {
  const r = mmc(10, 4, 3);
  close(r.Pw, 0.702247, 1e-6); close(r.Lq, 3.511236, 1e-6); close(r.L, 6.011236, 1e-6);
});

test('T27 · λ = μ con c = 1 es inestable', () => {
  const r = mmc(5, 5, 1);
  assert.equal(r.stable, false); assert.equal(r.L, Infinity);
});

test('T28 · ley de Little L = λ·W en todo caso estable', () => {
  for (let c = 1; c <= 6; c++) for (let l = 0.5; l <= 20; l += 0.7) for (const mu of [0.5, 2, 5, 11.3, 20]) {
    const r = mmc(l, mu, c);
    if (r.stable) close(r.L, l * r.W, 1e-12);
  }
});

test('T29 · simulación 5,000 h: L ≈ 3.948 (±5% de 4)', () => {
  const r = simQueue({ lambda: 4, mu: 5, c: 1, seed: 42, hours: 5000 });
  round(r.Lsim, 3.948, 3);
  assert.ok(Math.abs(r.Lsim - 4) / 4 <= 0.05);
});

test('T30 · línea en serie λ = 3.5, μ = (6, 4, 5)', () => {
  const r = serialLine(3.5, [{ mu: 6, c: 1 }, { mu: 4, c: 1 }, { mu: 5, c: 1 }]);
  assert.equal(r.bottleneck, 1); close(r.rows[1].util, 0.875);
  assert.equal(r.cap, 4); round(r.Ltot, 10.733, 3); round(r.Wtot, 3.067, 3);
});

test('run() con valores por defecto y serie de 200 intervalos', () => {
  const r = run(defaults(PARAMS));
  assert.equal(r.line.bottleneck, 1);
  assert.equal(r.sim.series.t.length, 201);
});
