import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, eoq, PARAMS } from '../public/js/sims/eoq.js';
import { defaults } from '../public/js/lib/params.js';
import { close, round } from './helpers.js';
import { mulberry32 } from '../public/js/lib/random.js';

test('T11 · Q*, CT*, N, T', () => {
  const r = run({ D: 1200, S: 50, H: 2, L: 0, Qc: 300 });
  close(r.Q, 244.94897, 1e-7); round(r.Q, 244.9, 1);
  round(r.TC, 489.90, 2); round(r.N, 4.899, 3); round(r.T, 74.5, 1);
});

test('T12 · ROP y sobrecosto con L = 5, Qc = 300', () => {
  const r = run(defaults(PARAMS));
  round(r.ROP, 16.44, 2); round(r.penalty * 100, 2.06, 2);
});

test('T13 · CT(1.25·Q*)/CT(Q*) = 1.025 para cualquier D, S, H', () => {
  const rng = mulberry32(13);
  for (let k = 0; k < 100; k++) {
    const p = { D: 100 + rng() * 9900, S: 5 + rng() * 495, H: 0.25 + rng() * 19.75 };
    const r = eoq(p);
    close(r.tc(1.25 * r.Q) / r.TC, 1.025, 1e-9);
  }
});

test('diente de sierra con Qc = 300: 4 picos completos en el año', () => {
  const r = run(defaults(PARAMS));
  const peaks = r.saw.ys.filter((y, i) => i % 2 === 0 && y === 300 && r.saw.xs[i + 1] - r.saw.xs[i] >= 365 * 300 / 1200 - 1e-9);
  assert.equal(peaks.length, 4);
});
