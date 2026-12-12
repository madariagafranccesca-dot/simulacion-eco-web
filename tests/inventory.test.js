import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demandSeries, safety, summarizeUntil } from '../public/js/sims/inventory.js';
import { run as runReorder, PARAMS as RP } from '../public/js/sims/reorder-point.js';
import { run as runReview, PARAMS as RS } from '../public/js/sims/review-systems.js';
import { defaults } from '../public/js/lib/params.js';
import { round } from './helpers.js';

test('T14 · demandSeries con semilla 42', () => {
  assert.deepEqual(demandSeries({ dMean: 20, dSd: 5, days: 5, seed: 42 }), [15, 19, 11, 14, 17]);
});

test('T15 · z, SS y ROP con NS = 95%', () => {
  const p = { dMean: 20, dSd: 5, L: 4, service: 95 };
  const { z, SS } = safety(p, p.L);
  round(z, 1.6449, 4); round(SS, 16.45, 2); round(p.dMean * p.L + SS, 96.45, 2);
});

test('T16 · punto de reorden con valores por defecto', () => {
  const r = runReorder(defaults(RP));
  round(r.ROP, 100.50, 2);
  assert.equal(r.orders, 26); assert.equal(r.lost, 8); assert.equal(r.stockDays, 1);
  round(r.fill * 100, 99.78, 2); round(r.avg, 91.48, 2);
  assert.deepEqual(summarizeUntil(r, r.demand, r.demand.length),
    { lost: r.lost, total: r.total, orders: r.orders, stockDays: r.stockDays, fill: r.fill, avg: r.avg });
});

test('T17 · revisión periódica con T = 7', () => {
  const { continuous, periodic } = runReview(defaults(RS));
  round(periodic.S, 254.00, 2); round(periodic.SS, 34.00, 2);
  assert.equal(periodic.orders, 26); assert.equal(periodic.lost, 0);
  round(periodic.avg, 114.45, 2);
  assert.ok(periodic.avg > continuous.avg);
  round(continuous.avg, 91.48, 2); round(continuous.SS, 20.5, 1);
});

test('σd = 0: sin faltantes y SS = 0', () => {
  const r = runReorder({ ...defaults(RP), dSd: 0 });
  assert.equal(r.SS, 0); assert.equal(r.stockDays, 0); assert.equal(r.lost, 0);
});
