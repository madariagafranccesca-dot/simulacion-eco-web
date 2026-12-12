// Generadores pseudoaleatorios con semilla y distribuciones.
// Portado sin cambios de docs/sims-reference.js: misma semilla → mismo resultado.
// No se usa el generador global del navegador: toda aleatoriedad entra por una semilla.

/** PRNG mulberry32: devuelve una función que produce números en [0, 1). */
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal estándar por Box-Muller (consume 2 números por muestra). */
export function normal(rng) {
  let u = 0;
  while (u === 0) u = rng();
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Exponencial con tasa `rate`. */
export function expo(rng, rate) { return -Math.log(1 - rng()) / rate; }

/** Poisson con media `lam` (método de Knuth). */
export function poisson(rng, lam) {
  const L = Math.exp(-lam); let k = 0, p = 1;
  do { k++; p *= rng(); } while (p > L);
  return k - 1;
}
