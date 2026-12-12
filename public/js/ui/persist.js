// Persistencia: escenarios en localStorage y enlaces para compartir.

export const STORAGE_KEY = 'simulab:v1:escenarios';
export const MAX_SCENARIOS = 50;

export function listScenarios(ruta) {
  try {
    const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(all)) return [];
    return ruta ? all.filter(s => s && s.ruta === ruta) : all;
  } catch { return []; }
}

export function saveScenario(ruta, nombre, params) {
  try {
    const all = listScenarios();
    const item = { id: Date.now().toString(36) + '-' + all.length, ruta, nombre, params: { ...params }, fecha: new Date().toISOString() };
    all.unshift(item);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, MAX_SCENARIOS)));
    return item;
  } catch { return null; }
}

export function deleteScenario(id) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(listScenarios().filter(s => s.id !== id)));
    return true;
  } catch { return false; }
}

/** Copia el enlace actual; devuelve true si se pudo. */
export async function copyLink(href = location.href) {
  try {
    await navigator.clipboard.writeText(href);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = href; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }
}
