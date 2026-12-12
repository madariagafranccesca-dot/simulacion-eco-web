// Cadena del Beer Game: 4 eslabones con medidores SVG de inventario y pendientes.
// Las barras y cifras se interpolan entre semanas con requestAnimationFrame.
import { tween } from './tween.js';
import { fmt } from '../../lib/format.js';

const NS = 'http://www.w3.org/2000/svg';
const ROLES = ['Minorista', 'Mayorista', 'Distribuidor', 'Fábrica'];

function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

export function createBeerChain(container) {
  container.innerHTML = '';
  const nodes = ROLES.map((name, i) => {
    const card = document.createElement('div');
    card.className = 'beer-node';
    card.innerHTML = `<p class="beer-role">${name}</p>`;
    const svg = el('svg', { viewBox: '0 0 120 64', 'aria-hidden': 'true', focusable: 'false', class: 'beer-gauge' }, card);
    el('text', { x: 0, y: 9, class: 'gauge-label' }, svg).textContent = 'inventario';
    el('rect', { x: 0, y: 12, width: 120, height: 16, rx: 4, class: 'gauge-track' }, svg);
    const inv = el('rect', { x: 0, y: 12, width: 0, height: 16, rx: 4, class: 'gauge-inv' }, svg);
    el('text', { x: 0, y: 43, class: 'gauge-label' }, svg).textContent = 'pendientes';
    el('rect', { x: 0, y: 46, width: 120, height: 16, rx: 4, class: 'gauge-track' }, svg);
    const back = el('rect', { x: 0, y: 46, width: 0, height: 16, rx: 4, class: 'gauge-back' }, svg);
    const dl = document.createElement('dl');
    dl.className = 'beer-stats';
    dl.innerHTML = '<div><dt>Inventario</dt><dd data-k="inv"></dd></div><div><dt>Pendientes</dt><dd data-k="back"></dd></div>' +
      '<div><dt>Último pedido</dt><dd data-k="order"></dd></div><div><dt>Costo acumulado</dt><dd data-k="cost"></dd></div>';
    card.appendChild(dl);
    container.appendChild(card);
    if (i < 3) {
      const arrow = document.createElement('div');
      arrow.className = 'beer-arrow'; arrow.setAttribute('aria-hidden', 'true');
      arrow.innerHTML = '<span>→</span><span>←</span>';
      arrow.title = 'Pedidos hacia la derecha, envíos hacia la izquierda';
      container.appendChild(arrow);
    }
    const out = {};
    dl.querySelectorAll('dd').forEach(d => { out[d.dataset.k] = d; });
    return { inv, back, out, cur: { inv: 0, back: 0, order: 0, cost: 0 }, cancel: () => {} };
  });

  let scale = 40; // cajas que llenan el medidor (máximo de la corrida)
  function paint(node, v) {
    node.inv.setAttribute('width', (Math.min(scale, Math.max(0, v.inv)) / scale * 120).toFixed(1));
    node.back.setAttribute('width', (Math.min(scale, Math.max(0, v.back)) / scale * 120).toFixed(1));
    node.out.inv.textContent = fmt(Math.round(v.inv)) + ' cajas';
    node.out.back.textContent = fmt(Math.round(v.back)) + ' cajas';
    node.out.order.textContent = fmt(Math.round(v.order)) + ' cajas';
    node.out.cost.textContent = '$' + fmt(v.cost, 1);
  }

  return {
    /** @param {{inv, back, order, cost}[]} roles */
    update(roles, ms = 240, max = 40) {
      scale = Math.max(1, max);
      roles.forEach((target, i) => {
        const node = nodes[i];
        node.cancel();
        const from = { ...node.cur };
        node.cur = { ...target };
        node.cancel = tween(from, target, ms, v => paint(node, v));
      });
    },
  };
}
