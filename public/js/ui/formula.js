// Renderiza fórmulas con KaTeX (cargado como script global antes que los módulos).

export function renderTex(el, tex) {
  if (!el) return;
  if (window.katex) {
    window.katex.render(tex, el, { throwOnError: false, displayMode: true, output: 'htmlAndMathml' });
  } else {
    el.textContent = tex;
  }
}

/** Renderiza todos los elementos con [data-tex] dentro de `root`. */
export function renderAll(root = document) {
  root.querySelectorAll('[data-tex]').forEach(el => renderTex(el, el.dataset.tex));
}
