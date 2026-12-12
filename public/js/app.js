// Punto de entrada: arma las pantallas de simulación, registra Alpine.data(...) y Alpine.store('route').
// Este módulo se ejecuta antes que Alpine (ver el orden de scripts en index.html).
import { onRoute } from './router.js';
import { simComponent } from './ui/sim-component.js';
import { renderAll } from './ui/formula.js';
import supplyDemand from './views/supply-demand.js';
import compound from './views/compound-interest.js';
import eoq from './views/eoq.js';
import reorder from './views/reorder-point.js';
import review from './views/review-systems.js';
import bullwhip from './views/bullwhip.js';
import beerGame from './views/beer-game.js';
import queues from './views/queues.js';

export const VIEWS = [supplyDemand, compound, eoq, reorder, review, bullwhip, beerGame, queues];
const APP = 'SimulacionEcoWeb';

// 1. Clona la anatomía común (#tpl-sim) en cada <section data-sim> y coloca sus bloques propios.
const tpl = document.getElementById('tpl-sim');
for (const section of document.querySelectorAll('section[data-sim]')) {
  const body = tpl.content.cloneNode(true);
  for (const extra of section.querySelectorAll('template[data-extra]')) {
    const slot = body.querySelector(`[data-slot="${extra.dataset.extra}"]`);
    if (slot) slot.replaceWith(extra.content.cloneNode(true));
    extra.remove();
  }
  body.querySelectorAll('[data-slot]').forEach(s => s.remove());
  section.appendChild(body);
}

function titleFor(name) {
  const v = VIEWS.find(x => x.route === name);
  return v ? `${v.title} · ${APP}` : `${APP} · Simulaciones económicas`;
}

let firstRoute = true;

document.addEventListener('alpine:init', () => {
  const Alpine = window.Alpine;

  Alpine.store('route', { name: '', query: {} });
  Alpine.store('toast', {
    msg: '', n: 0, timer: 0,
    show(msg) {
      this.msg = ''; clearTimeout(this.timer);
      // Pequeño retraso para que los lectores de pantalla anuncien mensajes repetidos.
      setTimeout(() => { this.msg = msg; this.n++; }, 30);
      this.timer = setTimeout(() => { this.msg = ''; }, 3200);
    },
  });
  Alpine.store('views', VIEWS.map(v => ({ route: v.route, num: v.num, title: v.title, short: v.short, lead: v.lead })));

  for (const v of VIEWS) Alpine.data(v.component, simComponent(v));

  onRoute(route => {
    const store = Alpine.store('route');
    store.name = route.name; store.query = route.query;
    document.title = titleFor(route.name);
    const focus = !firstRoute;
    firstRoute = false;
    if (focus) {
      // Mueve el foco al <h1> de la sección visible tras el cambio de ruta.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const sec = document.querySelector(route.name ? `section[data-sim="${route.name}"]` : '#inicio');
        const h1 = sec?.querySelector('h1');
        if (h1) { h1.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }
      }));
    }
  });
});

document.addEventListener('alpine:initialized', () => renderAll(document.getElementById('inicio') || document));
