// Formato numérico es-MX (punto decimal, coma de miles: 1,200.5).

export function fmt(x, dec) {
  if (!isFinite(x)) return '—';
  return Number(x).toLocaleString('es-MX', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
}

/** Moneda genérica: $1,200.50 (negativos como −$12.00). */
export function money(x, dec = 2) {
  if (!isFinite(x)) return '—';
  return (x < 0 ? '−$' : '$') + fmt(Math.abs(x), dec);
}

/** Porcentaje a partir de una fracción: pct(0.0206, 1) → "2.1%". */
export function pct(frac, dec = 1) {
  if (!isFinite(frac)) return '—';
  return fmt(frac * 100, dec) + '%';
}
