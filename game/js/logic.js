// The rules of Plopp, with no graphics in them, so they can be tested in Node.
// x runs right, y runs DOWN (depth). One unit is one centimetre of well. The same seed gives the same well.

export const HALF = 2.5;            // half the width of the well
export const STEP = 1 / 120;        // the rules always move in steps of this size
export const MAX_SIZE = 12, START_SIZE = 8, HIT_COST = 3;
export const LAYER = 80;            // every 80 cm the well changes colour and gets a little harder
export const PIN_RADIUS = 0.75;

const GRAVITY = 17, MAX_FALL = 8.2, RUN = 4.8, JUMP = 7.4;
const SPIT_EVERY = 0.14, SPIT_SPEED = 15, SPIT_RANGE = 9;
const HURT_FOR = 1.3, CRUMBLE_AFTER = 0.55;

export const radiusOf = (size) => 0.22 + size * 0.02;

// mulberry32: a small seeded random
const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(seed = 1) {
    this.seed = seed;
    this.rnd = seeded(seed);
    this.state = 'ready';           // ready, playing, over
    this.cause = null;              // 'pin' or 'thin'
    this.t = 0;
    this.ents = [];                 // ledges, crumbly blocks, creatures, crumbs and pellets
    this.events = [];               // what happened, for the view and the sounds; the page empties it
    this.nextId = 1;
    this.squashed = 0;
    this.p = { x: 0, y: 0, vx: 0, vy: 0, size: START_SIZE, face: 1, ground: null, hurt: 0, cool: 0, air: 0, wait: false, want: 0, spits: 0 };
    this.pin = { y: -8, turn: 0 };
    this.add('ledge', { x: 0, y: 1.1, w: 2.4, h: 0.5 });
    this.p.y = 1.1 - 0.25 - radiusOf(START_SIZE);
    this.rowY = 4.4; this.rowN = 0; this.lastSide = 1;
    this.fill();
  }

  get r() { return radiusOf(this.p.size); }
  get depth() { return Math.max(0, Math.floor(this.p.y)); }
  get layer() { return Math.floor(this.depth / LAYER); }

  add(kind, o) { const e = { id: this.nextId++, kind, ...o }; this.ents.push(e); return e; }
  say(type, o = {}) { this.events.push({ type, ...o }); }

  // ---- Building the well, a row at a time, always further down than can be seen.
  fill() { while (this.rowY < this.p.y + 18) this.row(); }

  row() {
    const { rnd } = this, y = this.rowY, n = this.rowN++, hard = clamp(y / 420, 0, 1);
    const pick = rnd();
    if (n > 2 && pick < 0.16) {                                   // open air, with something flying in it
      this.crumbs((rnd() - 0.5) * 2.4, y - 0.4, 3);
      this.flyer(y + 0.3);
      if (rnd() < hard) this.flyer(y + 1.5);
    } else if (pick < 0.58) {                                     // a shelf on one wall, usually the other one than before
      const side = rnd() < 0.78 ? -this.lastSide : this.lastSide, w = [1.6, 2.4, 3.2][Math.floor(rnd() * 3)];
      this.lastSide = side;
      const e = this.add('ledge', { x: side * (HALF - w / 2), y, w, h: 0.5 });
      this.populate(e, hard);
      if (rnd() < 0.35) this.crumbs(-side * (HALF - (2 * HALF - w) / 2), y - 0.2, 3);
    } else if (pick < 0.78) {                                     // an island in the middle
      const w = rnd() < 0.5 ? 1.6 : 2.4, e = this.add('ledge', { x: (rnd() - 0.5) * (w < 2 ? 0.9 : 0.1), y, w, h: 0.5 });
      this.populate(e, hard);
    } else {                                                      // two shelves, and a crumbly lid over the hole
      for (const s of [-1, 1]) { const e = this.add('ledge', { x: s * (HALF - 0.8), y, w: 1.6, h: 0.5 }); if (rnd() < 0.5) this.populate(e, hard); }
      if (rnd() < 0.75) for (const s of [-1, 1]) this.add('block', { x: s * 0.45, y, w: 0.9, h: 0.5, worn: 0 });
      else this.crumbs(0, y, 3);
    }
    if (n > 5 && rnd() < hard * 0.45) this.flyer(y + 1.5);
    this.rowY += 2.9 + rnd() * 0.9;
  }

  populate(ledge, hard) {
    const { rnd } = this, top = ledge.y - ledge.h / 2, roll = rnd();
    if (this.rowN <= 2) return this.crumbs(ledge.x, top - 0.3, 2);
    if (roll < 0.36 + hard * 0.1) {
      this.add('mump', { x: ledge.x + (rnd() - 0.5) * 0.5, y: top - 0.3, r: 0.34, dir: rnd() < 0.5 ? -1 : 1, v: 0.7 + hard * 0.8, lo: ledge.x - ledge.w / 2 + 0.34, hi: ledge.x + ledge.w / 2 - 0.34 });
    } else if (roll < 0.52 + hard * 0.2) {
      this.add('pik', { x: ledge.x + (rnd() - 0.5) * (ledge.w - 0.9), y: top - 0.32, r: 0.33 });
    } else if (roll < 0.85) this.crumbs(ledge.x, top - 0.3, 2 + Math.floor(rnd() * 2));
  }

  crumbs(x, y, n) {
    for (let i = 0; i < n; i++) this.add('crumb', { x: clamp(x + (i - (n - 1) / 2) * 0.42, -HALF + 0.2, HALF - 0.2), y: y - (i % 2) * 0.12, r: 0.13, hue: Math.floor(this.rnd() * 6), vx: 0, vy: 0, loose: false });
  }

  flyer(y) {
    const amp = 0.8 + this.rnd() * 0.8, mid = (this.rnd() - 0.5) * 2 * (HALF - 0.4 - amp);
    this.add('flopp', { x: mid, y, y0: y, mid, amp, r: 0.33, speed: 1 + this.rnd() * 0.8, phase: this.rnd() * 6.28, dir: 1 });
  }

  // ---- Playing. input: { axis: -1..1, spit: held down? }
  start() { if (this.state === 'ready') { this.state = 'playing'; this.say('start'); } }

  advance(dt, input) {
    this.left = (this.left || 0) + Math.min(dt, 0.1);
    while (this.left >= STEP) { this.left -= STEP; this.step(input); }
  }

  step({ axis = 0, spit = false } = {}) {
    const dt = STEP, p = this.p;
    this.t += dt;
    this.creatures(dt);
    if (this.state !== 'playing') { this.held = spit; return; }

    const pressed = spit && !this.held;
    this.held = spit;
    p.hurt = Math.max(0, p.hurt - dt);
    p.cool = Math.max(0, p.cool - dt);
    p.want = pressed ? 0.12 : Math.max(0, p.want - dt);
    if (!spit) p.wait = false;

    // Sideways: quick to start, a little slippery in the air.
    const aim = clamp(axis, -1, 1) * RUN, pull = (p.ground ? 42 : 30) * dt;
    p.vx += clamp(aim - p.vx, -pull, pull);
    if (Math.abs(axis) > 0.1) p.face = Math.sign(axis);

    // The one button: a jump from the ground, and spitting clay in the air.
    p.air = p.ground ? 0 : p.air + dt;
    if (p.want > 0 && p.air < 0.08 && p.vy >= 0) {
      p.vy = -JUMP; p.ground = null; p.air = 1; p.want = 0; p.wait = true;
      this.say('jump', { x: p.x, y: p.y + this.r });
    } else if (spit && !p.wait && !p.ground && p.cool === 0) {
      p.cool = SPIT_EVERY;
      if (p.size > 1) {
        p.size -= 1; p.spits += 1;
        p.vy = Math.max(Math.min(p.vy, 0.6) - 1.9, -3);
        // Every second blob stays whole where it lands, and can be picked up again.
        this.add('pellet', { x: p.x, y: p.y + this.r, r: 0.13, from: p.y, keeps: p.spits % 2 === 0 });
        this.say('spit', { x: p.x, y: p.y + this.r });
      } else if (pressed) this.say('empty');
    }

    p.vy = Math.min(p.vy + GRAVITY * dt, MAX_FALL);
    p.x += p.vx * dt; p.y += p.vy * dt;
    const wall = HALF - this.r;
    if (Math.abs(p.x) > wall) { p.x = Math.sign(p.x) * wall; p.vx = 0; }
    this.collide();
    this.touch();
    this.pellets(dt);
    this.loose(dt);

    // The rolling pin comes down behind you, faster the deeper you are, and never falls far behind.
    const before = this.pin.y;
    this.pin.y = Math.max(this.pin.y + Math.min(1.05 + p.y * 0.0042, 2.9) * dt, p.y - 12);
    this.pin.turn += (this.pin.y - before) / PIN_RADIUS;
    if (this.state === 'playing' && p.y - this.r * 0.5 < this.pin.y + PIN_RADIUS) this.end('pin');

    this.fill();
    const gone = Math.min(this.pin.y - 1, p.y - 9);
    this.ents = this.ents.filter((e) => !e.dead && (e.y > gone || e.y > p.y - 9));
    if (this.layer !== this.lastLayer) { if (this.lastLayer !== undefined) this.say('layer', { n: this.layer }); this.lastLayer = this.layer; }
  }

  // Plopp is a circle, everything solid is a box. Push out along the shortest way.
  collide() {
    const p = this.p, r = this.r, fell = p.vy;
    let ground = null;
    for (const e of this.ents) {
      if (e.kind !== 'ledge' && e.kind !== 'block') continue;
      if (Math.abs(e.y - p.y) > 2) continue;
      const nx = clamp(p.x, e.x - e.w / 2, e.x + e.w / 2), ny = clamp(p.y, e.y - e.h / 2, e.y + e.h / 2);
      let dx = p.x - nx, dy = p.y - ny, d = Math.hypot(dx, dy);
      if (d >= r + 0.004) continue;
      if (d < 1e-6) { dx = 0; dy = p.y < e.y ? -1 : 1; d = 1; p.y = e.y + dy * (e.h / 2 + r); }
      else if (d < r) { p.x += (dx / d) * (r - d); p.y += (dy / d) * (r - d); }
      const ux = dx / d, uy = dy / d;
      if (uy < -0.55) { if (p.vy >= 0) { p.vy = 0; ground = e; } }
      else if (uy > 0.55) { if (p.vy < 0) p.vy = 0; }
      else if (p.vx * ux < 0) p.vx = 0;
    }
    // Growing next to a wall must not push Plopp into it.
    p.x = clamp(p.x, -HALF + this.r, HALF - this.r);
    if (ground && !p.ground && fell > 1.5) this.say('land', { x: p.x, y: p.y + r, hard: fell / MAX_FALL });
    p.ground = ground;
    if (ground?.kind === 'block') { ground.worn += STEP; if (ground.worn > CRUMBLE_AFTER) this.crumble(ground); }
  }

  crumble(e) {
    if (e.dead) return;
    e.dead = true; if (this.p.ground === e) this.p.ground = null;
    this.say('crumble', { x: e.x, y: e.y });
    this.drop(e.x, e.y, 1);
  }

  drop(x, y, n) {
    for (let i = 0; i < n; i++) this.add('crumb', { x: clamp(x, -HALF + 0.2, HALF - 0.2), y, r: 0.13, hue: Math.floor(this.rnd() * 6), vx: (this.rnd() - 0.5) * 3, vy: -2.5 - this.rnd() * 2, loose: true });
  }

  squash(e, how) {
    if (e.dead) return;
    e.dead = true; this.squashed++;
    this.say('squash', { x: e.x, y: e.y, what: e.kind, how });
    this.drop(e.x, e.y - 0.1, how === 'stomp' ? 3 : 2);
  }

  touch() {
    const p = this.p, r = this.r;
    for (const e of this.ents) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (e.kind === 'crumb') {
        if (d < r + e.r + 0.05) {
          e.dead = true;
          p.size = Math.min(MAX_SIZE, p.size + 1);
          this.say('crumb', { x: e.x, y: e.y, hue: e.hue });
        } else if (d < r + 0.75 && d > 0) { e.x -= (dx / d) * 5 * STEP; e.y -= (dy / d) * 5 * STEP; }
      } else if (e.kind === 'mump' || e.kind === 'flopp' || e.kind === 'pik') {
        if (d > r + e.r * 0.85) continue;
        if (e.kind !== 'pik' && p.vy > 0.5 && p.y < e.y - 0.12) {
          this.squash(e, 'stomp');
          p.vy = -6.2; p.ground = null; p.air = 1; p.wait = true;   // let go of the button before spitting again
        } else if (p.hurt === 0) this.hurt(e);
      }
    }
  }

  hurt(e) {
    const p = this.p;
    if (p.size <= HIT_COST) { p.size = 1; return this.end('thin'); }
    p.size -= HIT_COST; p.hurt = HURT_FOR;
    p.vx = (p.x < e.x ? -1 : 1) * 4; p.vy = -4.2; p.ground = null; p.air = 1;
    this.say('hurt', { x: p.x, y: p.y });
  }

  pellets(dt) {
    for (const b of this.ents) {
      if (b.kind !== 'pellet' || b.dead) continue;
      b.y += SPIT_SPEED * dt;
      if (b.y - b.from > SPIT_RANGE) { b.dead = true; continue; }
      for (const e of this.ents) {
        if (e.dead || Math.abs(e.y - b.y) > 1) continue;
        if (e.kind === 'ledge' || e.kind === 'block') {
          if (Math.abs(b.x - e.x) < e.w / 2 + 0.05 && Math.abs(b.y - e.y) < e.h / 2 + b.r) {
            b.dead = true;
            const top = e.y - e.h / 2;
            this.say('splat', { x: b.x, y: top });
            if (e.kind === 'block') this.crumble(e);
            else if (b.keeps) this.add('crumb', { x: b.x, y: top - 0.12, r: 0.13, hue: 6, vx: 0, vy: 0, loose: false });
            break;
          }
        } else if (e.r && e.kind !== 'crumb' && e.kind !== 'pellet' && Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r + 0.06) {
          b.dead = true; this.squash(e, 'spit'); break;
        }
      }
    }
  }

  // Crumbs that fly out of something fall until they lie on a ledge.
  loose(dt) {
    for (const c of this.ents) {
      if (c.kind !== 'crumb' || !c.loose) continue;
      c.vy = Math.min(c.vy + 12 * dt, 5); c.x += c.vx * dt; c.y += c.vy * dt;
      if (Math.abs(c.x) > HALF - c.r) { c.x = Math.sign(c.x) * (HALF - c.r); c.vx *= -0.5; }
      if (c.vy > 0) for (const e of this.ents) {
        if ((e.kind === 'ledge' || e.kind === 'block') && !e.dead && Math.abs(c.x - e.x) < e.w / 2 && c.y + c.r > e.y - e.h / 2 && c.y < e.y) { c.y = e.y - e.h / 2 - c.r; c.loose = false; break; }
      }
    }
  }

  creatures(dt) {
    for (const e of this.ents) {
      if (e.kind === 'mump') {
        e.x += e.dir * e.v * dt;
        if (e.x > e.hi) { e.x = e.hi; e.dir = -1; } else if (e.x < e.lo) { e.x = e.lo; e.dir = 1; }
      } else if (e.kind === 'flopp') {
        const a = this.t * e.speed + e.phase;
        e.x = e.mid + Math.sin(a) * e.amp; e.dir = Math.cos(a) < 0 ? -1 : 1; e.y = e.y0 + Math.sin(a * 2.3) * 0.16;
      }
    }
  }

  end(cause) {
    if (this.state === 'over') return;
    this.state = 'over'; this.cause = cause; this.overAt = this.t;
    this.say('over', { cause, x: this.p.x, y: this.p.y });
  }
}

// A simple player, for the tests and for ?demo: heads for the nearest hole and spits at what is in the way.
export function autopilot(g) {
  const p = g.p, r = g.r;
  const solid = g.ents.filter((e) => (e.kind === 'ledge' || e.kind === 'block') && e.y > p.y && e.y < p.y + 4.5);
  const next = solid.length ? Math.min(...solid.map((e) => e.y)) : null;
  let goal = 0;
  if (next !== null) {
    const row = solid.filter((e) => e.kind === 'ledge' && Math.abs(e.y - next) < 0.1).sort((a, b) => a.x - b.x);
    let from = -HALF, best = 1e9;
    for (const e of [...row, { x: HALF + 1, w: 2 }]) {
      const to = e.x - e.w / 2, mid = (from + to) / 2;
      if (to - from > 2 * r + 0.1 && Math.abs(mid - p.x) < best) { best = Math.abs(mid - p.x); goal = mid; }
      from = e.x + e.w / 2;
    }
  }
  const foe = g.ents.find((e) => ['mump', 'flopp', 'pik'].includes(e.kind) && e.y > p.y && e.y < p.y + 3.4 && Math.abs(e.x - p.x) < r + e.r + 0.12);
  const beside = g.ents.find((e) => ['mump', 'pik'].includes(e.kind) && Math.abs(e.y - p.y) < 0.5 && Math.abs(e.x - p.x) < 1.1 && Math.sign(e.x - p.x) === Math.sign(goal - p.x));
  const off = goal - p.x;
  const tick = Math.floor(g.t * 12) % 2 === 0;
  return { axis: Math.abs(off) < 0.06 ? 0 : clamp(off * 3, -1, 1), spit: p.ground ? !!beside && tick : !!foe && p.vy > 0 && p.size > 2 && !(p.wait && tick) };
}
