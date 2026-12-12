// Componente Alpine genérico para una pantalla de simulación.
// Cada vista (js/views/*.js) describe parámetros, KPI, gráficas, fórmulas y tarjetas;
// este componente se encarga del reloj, la URL, Guardar/Compartir y la sincronización con Chart.js.
import { defaults, clampParams, diffFromDefaults } from '../lib/params.js';
import { fmt } from '../lib/format.js';
import { SimClock, STATES, buttons } from './sim-controller.js';
import { createChart, updateChart, tableFromSpec, renderTable } from './chart.js';
import { renderTex } from './formula.js';
import { buildHash, replaceHash } from '../router.js';
import { listScenarios, saveScenario, deleteScenario, copyLink } from './persist.js';

const URL_DELAY = 300;

function stepDecimals(step) {
  const s = String(step ?? 1);
  return s.includes('.') ? s.length - s.indexOf('.') - 1 : 0;
}

/** Texto de un parámetro con su unidad: "$50", "8.00 %", "1,200 u/año". */
export function formatParam(def, v) {
  if (def.type === 'boolean') return v ? 'Sí' : 'No';
  if (def.type === 'select') return (def.options.find(o => o.value === v) || {}).label ?? String(v);
  const dec = def.unit === '%' ? Math.max(2, stepDecimals(def.step)) : stepDecimals(def.step);
  const n = fmt(v, dec);
  if (def.unit === '$') return v < 0 ? '−$' + fmt(-v, dec) : '$' + n;
  if (def.unit === '%') return n + ' %';
  return def.unit ? `${n} ${def.unit}` : n;
}

export function simComponent(view) {
  return () => {
    // Estado no reactivo: instancias de Chart.js, resultado completo y reloj.
    let result = null;
    let clock = null;
    let urlTimer = 0;
    const charts = new Map();
    const openTables = new Map();

    const component = {
      view,
      params: defaults(view.PARAMS),
      clockState: 'done',
      t: 0,
      rev: 0,
      scenarios: [],

      init() {
        clock = new SimClock(() => this.N, (state, t) => {
          this.clockState = state; this.t = t; this.rev++; this.draw();
        });
        this.applyRoute(this.$store.route, true);
        this.recompute();
        clock.complete();
        this.scenarios = listScenarios(view.route);
        this.$watch('params', () => this.onParams());
        this.$watch('$store.route', r => this.applyRoute(r, false));
        view.onInit?.(this);
      },

      // ----- Datos -----
      get result() { this.rev; return result; },
      get N() { return result ? view.horizon(this.params, result) : 0; },
      get sliderDefs() { return view.PARAMS.filter(d => d.type !== 'seed'); },
      get seedDef() { return view.PARAMS.find(d => d.type === 'seed'); },
      get kpis() { this.rev; return result ? view.kpis(result, this.params, this.t, this) : []; },
      get can() {
        const b = buttons(this.clockState);
        return view.buttons ? view.buttons(b, this) : b;
      },
      get chipTone() { return view.chipTone?.(this) ?? STATES[this.clockState].tone; },
      get chipText() {
        this.rev;
        const custom = view.chipText?.(this);
        if (custom) return custom;
        return `${STATES[this.clockState].label} · ${view.unit} ${fmt(this.t)} de ${fmt(this.N)}`;
      },

      recompute() {
        result = view.compute(Alpine.raw(this.params), this);
        this.rev++;
      },

      onParams() {
        this.recompute();
        clock.sync();
        view.afterParams?.(this);
        this.scheduleUrl();
      },

      // ----- Reloj -----
      play() { if (this.can.play) clock.play(); },
      pause() { if (this.can.pause) clock.pause(); },
      reset() { view.onReset?.(this); clock.reset(); if (view.afterReset) view.afterReset(this, clock); },
      setClock(state, t) { clock.set(state, t); },
      completeClock() { clock.complete(); },
      restoreDefaults() {
        view.onDefaults?.(this);
        this.params = defaults(view.PARAMS);
        this.recompute();
        clock.complete();
        this.scheduleUrl();
        this.$store.toast.show('Valores por defecto restaurados');
      },

      // ----- URL y escenarios -----
      applyRoute(route, initial) {
        if (!route || route.name !== view.route) { if (clock && this.clockState === 'running') clock.pause(); return; }
        const keys = Object.keys(route.query).filter(k => view.PARAMS.some(d => d.key === k));
        if (keys.length) {
          const next = clampParams(view.PARAMS, route.query);
          if (JSON.stringify(next) !== JSON.stringify(Alpine.raw(this.params))) {
            this.params = next;
            if (!initial) { this.recompute(); clock.complete(); }
          }
        } else if (!initial) {
          this.scheduleUrl(0);
        }
      },
      urlHash() { return buildHash(view.route, diffFromDefaults(view.PARAMS, Alpine.raw(this.params))); },
      scheduleUrl(delay = URL_DELAY) {
        clearTimeout(urlTimer);
        urlTimer = setTimeout(() => {
          if (this.$store.route.name === view.route) replaceHash(this.urlHash());
        }, delay);
      },
      async share() {
        clearTimeout(urlTimer);
        replaceHash(this.urlHash());
        const ok = await copyLink(location.href);
        this.$store.toast.show(ok ? 'Enlace copiado' : 'No se pudo copiar; copia la dirección de la barra del navegador');
      },
      save() {
        const fecha = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
        const item = saveScenario(view.route, `${view.short || view.title} · ${fecha}`, Alpine.raw(this.params));
        this.scenarios = listScenarios(view.route);
        this.$store.toast.show(item ? 'Escenario guardado' : 'No se pudo guardar (almacenamiento no disponible)');
      },
      loadScenario(s) {
        this.params = clampParams(view.PARAMS, s.params || {});
        this.recompute();
        clock.complete();
        this.scheduleUrl(0);
        this.$store.toast.show('Escenario cargado');
      },
      removeScenario(s) {
        deleteScenario(s.id);
        this.scenarios = listScenarios(view.route);
        this.$store.toast.show('Escenario eliminado');
      },
      scenarioDate(s) {
        try { return new Date(s.fecha).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; }
      },

      // ----- Controles -----
      fid(def) { return `${view.route}-${def.key}`; },
      hid(def) { return `${view.route}-${def.key}-ayuda`; },
      display(def) { return formatParam(def, this.params[def.key]); },
      setSeed(v) {
        const def = this.seedDef; if (!def) return;
        const n = Math.round(Number(v));
        this.params[def.key] = Number.isFinite(n) ? Math.min(def.max, Math.max(def.min, n)) : def.default;
      },

      // ----- Gráficas -----
      chartSpec(id) {
        const c = view.charts.find(x => x.id === id);
        return c.build(result, Alpine.raw(this.params), this.t, this);
      },
      mountChart(id, canvas) {
        if (charts.has(id)) { charts.get(id).destroy(); }
        charts.set(id, createChart(canvas, this.chartSpec(id)));
      },
      ariaFor(id) {
        this.rev;
        const c = view.charts.find(x => x.id === id);
        return result && c.aria ? c.aria(result, Alpine.raw(this.params), this.t, this) : c.title;
      },
      toggleTable(id, el, open) {
        if (open) { openTables.set(id, el); this.renderChartTable(id); } else openTables.delete(id);
      },
      renderChartTable(id) {
        const el = openTables.get(id); if (!el) return;
        const c = view.charts.find(x => x.id === id);
        const spec = this.chartSpec(id);
        const table = c.table ? c.table(result, Alpine.raw(this.params), this.t, this) : tableFromSpec(spec, c.xLabel);
        renderTable(el, c.title, table, c.decimals ?? 2);
      },
      draw() {
        if (!result) return;
        for (const [id, chart] of charts) updateChart(chart, this.chartSpec(id));
        for (const id of openTables.keys()) this.renderChartTable(id);
        view.onDraw?.(result, Alpine.raw(this.params), this.t, this);
      },

      renderTex(el, tex) { renderTex(el, tex); },
    };
    // Copia descriptores (no valores) para conservar los getters de la vista.
    if (view.mixin) Object.defineProperties(component, Object.getOwnPropertyDescriptors(view.mixin()));
    return component;
  };
}
