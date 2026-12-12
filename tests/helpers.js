import assert from 'node:assert/strict';

/** Igualdad relativa (por defecto 1e-6) con mensaje legible. */
export function close(actual, expected, tol = 1e-6, msg = '') {
  const scale = Math.max(1, Math.abs(expected));
  assert.ok(Math.abs(actual - expected) <= tol * scale, `${msg} esperado ${expected}, obtenido ${actual}`);
}

/** Igualdad absoluta a `dec` decimales (para valores publicados redondeados). */
export function round(actual, expected, dec, msg = '') {
  assert.equal(Number(actual.toFixed(dec)), expected, `${msg} esperado ${expected}, obtenido ${actual}`);
}
