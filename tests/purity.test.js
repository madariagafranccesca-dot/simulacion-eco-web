import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../public/js/', import.meta.url).pathname;
function files(dir) {
  return readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : []; });
}

test('ninguna llamada a Math.random en public/js', () => {
  for (const f of files(root)) assert.ok(!readFileSync(f, 'utf8').includes('Math.random'), f);
});

test('módulos puros: lib/ y sims/ no tocan DOM, window ni localStorage', () => {
  for (const f of [...files(join(root, 'lib')), ...files(join(root, 'sims'))]) {
    const src = readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '');
    for (const word of ['document', 'window', 'localStorage', 'navigator']) assert.ok(!new RegExp(`\\b${word}\\b`).test(src), `${f} usa ${word}`);
  }
});

test('cada simulación exporta run() y PARAMS válidos', async () => {
  for (const f of files(join(root, 'sims')).filter(f => !f.endsWith('inventory.js'))) {
    const m = await import(f);
    assert.equal(typeof m.run, 'function', f);
    for (const d of m.PARAMS) {
      assert.ok(d.key && d.label && 'default' in d, `${f} ${d.key}`);
      if (!d.type || d.type === 'range') assert.ok(d.min <= d.default && d.default <= d.max, `${f} ${d.key}`);
    }
  }
});
