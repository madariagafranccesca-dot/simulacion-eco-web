import { test } from 'node:test';
import assert from 'node:assert/strict';
import { supplyDemand, run, PARAMS } from '../public/js/sims/supply-demand.js';
import { defaults } from '../public/js/lib/params.js';
import { close, round } from './helpers.js';

const base = { a: 100, b: 2, c: -20, d: 2, tax: 0, ceiling: 0, P0: 45 };

test('T3 · equilibrio sin impuesto', () => {
  const r = run(base);
  close(r.P, 30); close(r.Q, 40); close(r.CS, 400); close(r.PS, 400);
});

test('T4 · impuesto de $10', () => {
  const r = run({ ...base, tax: 10 });
  close(r.P, 35); close(r.Ps, 25); close(r.Q, 30); close(r.tax, 300); close(r.DWL, 50);
});

test('T5 · precio máximo de $20 → escasez 40', () => {
  close(run({ ...base, ceiling: 20 }).shortage, 40);
});

test('T6 · valores por defecto y telaraña', () => {
  const r = run(defaults(PARAMS));
  round(r.P, 34.2857, 4); round(r.Q, 31.4286, 4);
  assert.equal(r.stable, true);
  assert.equal(r.cobweb.length, 21);
  close(r.cobweb.at(-1), r.P, 1e-2, 'converge a P*');
  const osc = supplyDemand({ ...base, P0: 40, periods: 20 });
  assert.equal(osc.stable, false);
  osc.cobweb.forEach((p, k) => assert.equal(p, k % 2 === 0 ? 40 : 20));
});
