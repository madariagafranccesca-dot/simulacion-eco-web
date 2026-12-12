// Interpolación numérica con requestAnimationFrame. Respeta prefers-reduced-motion.

const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Lleva `from` → `to` (objetos con los mismos campos numéricos) en `ms` milisegundos,
 * llamando `apply(valores)` en cada cuadro. Devuelve una función para cancelar.
 */
export function tween(from, to, ms, apply) {
  if (reduce() || ms <= 0) { apply(to); return () => {}; }
  let raf = 0; let start = 0;
  const ease = x => 1 - Math.pow(1 - x, 3);
  const frame = ts => {
    if (!start) start = ts;
    const k = Math.min(1, (ts - start) / ms), e = ease(k);
    const cur = {};
    for (const key of Object.keys(to)) cur[key] = (from[key] ?? to[key]) + (to[key] - (from[key] ?? to[key])) * e;
    apply(cur);
    if (k < 1) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
