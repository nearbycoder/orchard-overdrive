import { ENGINE, POST } from './layout.mjs';

export const INPUT = Object.freeze({ POWER: 1, BRAKE: 2, HOSE: 4, SWITCH: 8, BOOST: 16, HOLD: 32 });
export const MODE = Object.freeze({ SHED: 0, DRIVE: 1, ARRIVE: 2, DUST: 3, BROKEN: 4, LOOP: 5 });
export const K = Object.freeze({ RAIN: 1, BEND: 2, FORK: 3, WIND: 4, JUMP: 5, GATE: 6, PLANT: 7 });
export const SIG = Object.freeze({
  CATCH: 1, PERFECT: 2, WATER: 4, TOGGLE: 8, SAFE: 16, CLOSE: 32, HIT: 64, PLANT: 128,
  BOOST: 256, DRIP: 512, KITE: 1024, SERVICE: 2048, FAST: 4096, POINTS: 8192, PEAR: 16384,
  REPAIR: 32768, GUARD: 65536, TAIL: 131072,
});

export class Train {
  static async load(src = new URL('game.wasm', import.meta.url)) {
    const response = await fetch(src);
    if (!response.ok) throw new Error('The engine could not be loaded.');
    return new Train(await response.arrayBuffer());
  }
  constructor(bytes) {
    const mod = new WebAssembly.Module(bytes);
    const wasm = new WebAssembly.Instance(mod, {}).exports;
    wasm.__wasm_call_ctors?.();
    this.api = wasm;
    this.base = wasm.blood_alloc(ENGINE.length * 4, 16);
    this.mark = wasm.blood_alloc(POST.length * 4, 16);
    if (!this.base || !this.mark) throw new Error('No space for the engine.');
    // Memory is allocated once. Refresh this view if a future module grows it.
    this.state = Object.create(null);
    ENGINE.forEach((key, i) => Object.defineProperty(this.state, key, {
      enumerable: true, get: () => this.raw[i],
    }));
    this.refresh();
    this.reset();
  }
  refresh() {
    this.raw = new Int32Array(this.api.memory.buffer, this.base, ENGINE.length);
    this.post = new Int32Array(this.api.memory.buffer, this.mark, POST.length);
  }
  reset() { this.api.orchard_new(this.base); this.book(); }
  book() {
    this.length = this.api.orchard_length(this.base);
    this.reach = this.api.orchard_reach(this.base);
    this.posts = [];
    for (let i = 0; i < 28; i++) {
      this.api.orchard_post(this.base, i, this.mark);
      if (!this.post[1]) break;
      const p = { i };
      POST.forEach((key, j) => { p[key] = this.post[j]; });
      this.posts.push(p);
    }
    this.forks = this.posts.filter(p => p.kind === K.FORK);
  }
  snapshot() { return Array.from(this.raw); }
  restore(data) {
    if (!Array.isArray(data) || data.length !== this.raw.length ||
        !data.every(n => Number.isInteger(n) && (n | 0) === n)) return false;
    const old = this.raw.slice();
    this.raw.set(data);
    if (!this.api.orchard_valid(this.base)) { this.raw.set(old); return false; }
    this.book();
    return true;
  }
  start(stage, seed = 2718) {
    if (!this.api.orchard_start(this.base, stage, seed)) return false;
    this.book();
    return true;
  }
  service(n) { if (!this.api.orchard_trial(this.base, n)) return false; this.book(); return true; }
  unlock(i) { return this.api.orchard_unlock(i); }
  available(i) { return !!this.api.orchard_open(this.base,i); }
  get fittings() { return this.api.orchard_fittings(this.base); }
  step(keys) { this.api.orchard_step(this.base, keys); }
  retry() { this.api.orchard_retry(this.base); this.book(); }
  approach() { this.api.orchard_approach(this.base); }
  shed() { this.api.orchard_shed(this.base); this.book(); }
  buy(i) { const ok = this.api.orchard_buy(this.base, i); this.book(); return !!ok; }
  price(i) { return this.api.orchard_price(i); }
  swap(i, j) { const ok = this.api.orchard_swap(this.base, i, j); this.book(); return !!ok; }
  help(level, flags) { this.api.orchard_help(this.base, level, flags); this.book(); }
  get x() { return this.state.distance / 216; }
  get lead() { return this.state.lead / 216; }
  // Older cached builds can finish loading during a Pages deployment.
  get squall() { return this.api.orchard_squall?.(this.base) || 0; }
  get points() { return this.posts[this.api.orchard_points(this.base)] || null; }
  car(slot) { return Math.floor(this.state.order / (10 ** slot)) % 10; }
  done(p) { return !!(this.state.flags & (1 << p.i)); }
  high(n) { return !!(this.state.route & (1 << (n - 1))); }
  selected(p) { return !p.lane || p.kind === K.FORK || this.high(Math.abs(p.lane)) === (p.lane > 0); }
  // Presentation only. All actual timing, track commitment and awards live in Blood.
  ahead() {
    const x = this.x;
    let danger = null, rain = null, plot = null;
    for (const p of this.posts) {
      if (p.x > x + 200) break;
      if (this.done(p) || !this.selected(p)) continue;
      if (p.kind === K.RAIN) rain ??= p;
      else if (p.kind === K.PLANT) plot ??= p;
      else if (p.kind !== K.FORK) danger ??= p;
    }
    return { danger, rain, plot, points: this.points };
  }
}
