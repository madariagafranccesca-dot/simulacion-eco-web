// Rutas con hash: #/ruta?clave=valor. No usa librerías de terceros.

export const ROUTES = ['', 'oferta-demanda', 'interes-compuesto', 'eoq', 'punto-reorden', 'revision', 'efecto-latigo', 'beer-game', 'colas'];

/** Lee un hash ("#/eoq?D=2400") y devuelve { name, query }. Rutas desconocidas → inicio. */
export function parseHash(hash) {
  const raw = (hash || '').replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  const name = ROUTES.includes(path) ? path : '';
  const query = {};
  for (const [k, v] of new URLSearchParams(qs)) query[k] = v;
  return { name, query };
}

/** Construye "#/ruta?clave=valor" con los parámetros dados (en el orden recibido). */
export function buildHash(name, params = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) qs.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  const s = qs.toString();
  return '#/' + name + (s ? '?' + s : '');
}

export function currentRoute() { return parseHash(location.hash); }

/** Reemplaza el hash sin agregar una entrada al historial (no dispara hashchange). */
export function replaceHash(hash) {
  if (location.hash === hash) return;
  history.replaceState(history.state, '', location.pathname + location.search + hash);
}

/** Llama a `fn(route)` al cargar y en cada cambio de hash (incluye atrás/adelante). */
export function onRoute(fn) {
  window.addEventListener('hashchange', () => fn(currentRoute()));
  fn(currentRoute());
}
