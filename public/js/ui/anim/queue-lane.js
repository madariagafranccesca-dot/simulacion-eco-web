// Carril de la cola: servidores ocupados/libres y clientes en fila (máximo 14 círculos + "+n").
// Los clientes que entran o salen se interpolan con requestAnimationFrame.
import { tween } from './tween.js';

const NS = 'http://www.w3.org/2000/svg';
const MAX = 14;
const W = 640, H = 150;

function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

export function createQueueLane(container) {
  container.innerHTML = '';
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', focusable: 'false', class: 'lane-svg' }, container);
  el('line', { x1: 16, y1: H / 2, x2: 470, y2: H / 2, class: 'lane-floor' }, svg);
  const label = el('text', { x: 16, y: 22, class: 'lane-label' }, svg); label.textContent = 'Fila';
  const label2 = el('text', { x: 500, y: 22, class: 'lane-label' }, svg); label2.textContent = 'Servidores';
  const queueG = el('g', {}, svg);
  const serverG = el('g', {}, svg);
  const more = el('text', { x: 16, y: H / 2 + 44, class: 'lane-more' }, svg);
  const circles = [];
  for (let k = 0; k < MAX; k++) {
    const cx = 450 - k * 31;
    circles.push(el('circle', { cx, cy: H / 2, r: 11, class: 'lane-client', opacity: 0 }, queueG));
  }
  let servers = [];
  let shown = 0; let cancel = () => {};

  function layoutServers(c) {
    serverG.innerHTML = ''; servers = [];
    const gap = Math.min(30, (H - 40) / c);
    const top = 34 + ((H - 40) - gap * c) / 2;
    for (let k = 0; k < c; k++) {
      const y = top + k * gap;
      const box = el('rect', { x: 500, y, width: 120, height: gap - 6, rx: 5, class: 'lane-server' }, serverG);
      const dot = el('circle', { cx: 520, cy: y + (gap - 6) / 2, r: Math.min(9, (gap - 6) / 2 - 2), class: 'lane-client', opacity: 0 }, serverG);
      servers.push({ box, dot });
    }
  }

  return {
    update({ c, n }) {
      if (servers.length !== c) layoutServers(c);
      const busy = Math.min(n, c), q = Math.max(0, n - c);
      servers.forEach((s, k) => {
        s.box.setAttribute('class', 'lane-server' + (k < busy ? ' is-busy' : ''));
        s.dot.setAttribute('opacity', k < busy ? 1 : 0);
      });
      const target = Math.min(q, MAX);
      more.textContent = q > MAX ? `+${q - MAX}` : '';
      cancel();
      const from = { v: shown };
      cancel = tween(from, { v: target }, 220, ({ v }) => {
        shown = v;
        circles.forEach((ci, k) => ci.setAttribute('opacity', Math.max(0, Math.min(1, v - k)).toFixed(2)));
      });
    },
  };
}
