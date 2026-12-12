import { test } from 'node:test';
import { run, PARAMS } from '../public/js/sims/compound-interest.js';
import { defaults } from '../public/js/lib/params.js';
import { round } from './helpers.js';

const base = { pv: 1000, rate: 10, years: 10, pmt: 0, rateB: 0, inflation: 0 };

test('T7 · capitalización anual', () => round(run({ ...base, m: 1 }).FV, 2593.74, 2));
test('T8 · capitalización continua', () => round(run({ ...base, m: 0 }).FV, 2718.28, 2));
test('T9 · mensual sin aportes', () => round(run({ ...base, pv: 10000, rate: 8, m: 12 }).FV, 22196.40, 2));

test('T10 · valores por defecto', () => {
  const r = run(defaults(PARAMS));
  round(r.FV, 40491.01, 2); round(r.FVB, 31998.32, 2);
  round(r.ear * 100, 8.300, 3); round(r.realFV, 27354.27, 2); round(r.double, 8.69, 2);
});
