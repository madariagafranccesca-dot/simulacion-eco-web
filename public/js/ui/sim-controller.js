// Máquina de estados del reloj de simulación: Completada · Corriendo · En pausa · Reiniciada.
// ~90 pasos por corrida, ≈ 60 ms por paso, con requestAnimationFrame.

export const STATES = {
  done: { label: 'Completada', tone: 'ok' },
  running: { label: 'Corriendo', tone: 'accent' },
  paused: { label: 'En pausa', tone: 'warn' },
  reset: { label: 'Reiniciada', tone: 'muted' },
};

export const STEPS_PER_RUN = 90;
export const STEP_MS = 60;

/** Qué botones están activos en cada estado (tabla de la sección 6). */
export function buttons(state) {
  return { play: state !== 'running', pause: state === 'running', reset: true };
}

export class SimClock {
  /** @param {() => number} getN horizonte actual  @param {(state, t) => void} onChange */
  constructor(getN, onChange) {
    this.getN = getN; this.onChange = onChange;
    this.state = 'done'; this.t = getN(); this.acc = this.t;
    this.raf = 0; this.last = 0;
  }
  emit() { this.onChange(this.state, this.t); }
  play() {
    if (this.state === 'running') return;
    const N = this.getN();
    if (this.state === 'done' || this.t >= N) { this.t = 0; this.acc = 0; }
    this.state = 'running'; this.last = 0; this.emit();
    this.raf = requestAnimationFrame(ts => this.frame(ts));
  }
  frame(ts) {
    if (this.state !== 'running') return;
    if (!this.last) this.last = ts;
    const steps = Math.floor((ts - this.last) / STEP_MS);
    if (steps > 0) {
      this.last += steps * STEP_MS;
      const N = this.getN();
      this.acc = Math.min(N, this.acc + steps * Math.max(N / STEPS_PER_RUN, 1e-9));
      const t = Math.min(N, Math.round(this.acc));
      if (t >= N) { this.t = N; this.state = 'done'; this.emit(); return; }
      if (t !== this.t) { this.t = t; this.emit(); }
    }
    this.raf = requestAnimationFrame(x => this.frame(x));
  }
  pause() {
    if (this.state !== 'running') return;
    cancelAnimationFrame(this.raf); this.state = 'paused'; this.emit();
  }
  reset() {
    cancelAnimationFrame(this.raf); this.state = 'reset'; this.t = 0; this.acc = 0; this.emit();
  }
  complete() {
    cancelAnimationFrame(this.raf); this.state = 'done'; this.t = this.getN(); this.acc = this.t; this.emit();
  }
  /** Fija t manualmente (modo jugador del Beer Game). */
  set(state, t) {
    cancelAnimationFrame(this.raf); this.state = state; this.t = t; this.acc = t; this.emit();
  }
  /** Tras cambiar un parámetro: conserva el estado y recorta t al nuevo horizonte. */
  sync() {
    const N = this.getN();
    if (this.state === 'done') this.t = N;
    this.t = Math.min(this.t, N); this.acc = Math.min(this.acc, N); this.emit();
  }
  stop() { cancelAnimationFrame(this.raf); }
}
