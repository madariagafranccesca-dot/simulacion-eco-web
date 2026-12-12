// Utilidades puras sobre las definiciones PARAMS de cada simulación.
// Una definición es { key, label, min, max, step, default, unit, type?, options?, help? }.
// type: 'range' (por defecto), 'select', 'boolean' o 'seed'.

export function defaults(defs) {
  const out = {};
  for (const d of defs) out[d.key] = d.default;
  return out;
}

/** Convierte y recorta un valor crudo (número, texto de la URL) al rango de su definición. */
export function clampValue(def, raw) {
  if (def.type === 'boolean') {
    if (typeof raw === 'boolean') return raw;
    if (raw === '1' || raw === 'true' || raw === 1) return true;
    if (raw === '0' || raw === 'false' || raw === 0) return false;
    return def.default;
  }
  let v = typeof raw === 'number' ? raw : parseFloat(raw);
  if (!Number.isFinite(v)) return def.default;
  if (def.type === 'select') {
    const vals = def.options.map(o => o.value);
    return vals.includes(v) ? v : def.default;
  }
  if (def.type === 'seed') v = Math.round(v);
  if (def.min != null && v < def.min) v = def.min;
  if (def.max != null && v > def.max) v = def.max;
  if (def.step && def.type !== 'seed') {
    const base = def.min ?? 0;
    const dec = decimals(def.step);
    v = Number((base + Math.round((v - base) / def.step) * def.step).toFixed(dec));
    if (def.max != null && v > def.max) v = def.max;
  }
  return v;
}

/** Recorta un objeto completo de parámetros; las claves ausentes toman su valor por defecto. */
export function clampParams(defs, raw = {}) {
  const out = {};
  for (const d of defs) out[d.key] = d.key in raw ? clampValue(d, raw[d.key]) : d.default;
  return out;
}

/** Solo los parámetros distintos del valor por defecto (para la URL). */
export function diffFromDefaults(defs, params) {
  const out = {};
  for (const d of defs) if (params[d.key] !== d.default) out[d.key] = params[d.key];
  return out;
}

function decimals(step) {
  const s = String(step);
  return s.includes('.') ? s.length - s.indexOf('.') - 1 : 0;
}
