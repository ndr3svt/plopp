import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, autopilot, HALF, MAX_SIZE, STEP, START_SIZE, HIT_COST, radiusOf } from '../game/js/logic.js';

const play = (seed, seconds, each = () => {}) => {
  const g = new Game(seed); g.start();
  for (let i = 0; i < seconds / STEP && g.state === 'playing'; i++) { g.step(autopilot(g)); each(g); g.events.length = 0; }
  return g;
};
// An empty well, so a test meets only what it puts there.
const empty = () => { const g = new Game(1); g.start(); g.ents = []; g.fill = () => {}; g.p.y = 50; g.pin.y = 38; return g; };
const run = (g, seconds, input = {}) => { for (let i = 0; i < seconds / STEP; i++) g.step(input); };

test('the same seed gives the same game', () => {
  const a = play(7, 20), b = play(7, 20);
  assert.deepEqual([a.p, a.pin, a.ents], [b.p, b.pin, b.ents]);
  assert.notDeepEqual(a.ents.map((e) => e.x), play(8, 20).ents.map((e) => e.x));
});

test('nothing breaks in long runs: Plopp stays in the well, with a sane size', () => {
  const depths = [];
  for (let seed = 1; seed <= 40; seed++) {
    const g = play(seed, 90, (g) => {
      assert.ok(Number.isFinite(g.p.x + g.p.y + g.p.vx + g.p.vy));
      assert.ok(Math.abs(g.p.x) <= HALF - g.r + 1e-6, 'through the wall');
      assert.ok(g.p.size >= 1 && g.p.size <= MAX_SIZE);
      assert.ok(g.ents.length < 220, 'things pile up');
    });
    depths.push(g.depth);
  }
  depths.sort((a, b) => a - b);
  console.log('autopilot depths, lowest / middle / highest:', depths[0], depths[20], depths[39]);
  assert.ok(depths[20] > 60, 'even a simple player gets somewhere');
});

test('every row leaves a way down, for Plopp at full size', () => {
  const wide = 2 * radiusOf(MAX_SIZE);
  for (let seed = 1; seed <= 60; seed++) {
    const g = new Game(seed); g.p.y = 600; g.fill();
    const rows = new Map();
    for (const e of g.ents) if (e.kind === 'ledge') rows.set(e.y, [...(rows.get(e.y) || []), e]);
    for (const row of rows.values()) {
      row.sort((a, b) => a.x - b.x);
      let from = -HALF, gap = 0;
      for (const e of row) { gap = Math.max(gap, e.x - e.w / 2 - from); from = e.x + e.w / 2; }
      assert.ok(Math.max(gap, HALF - from) > wide + 0.1);
    }
  }
});

test('spitting costs clay and slows the fall, and stops at the last bit', () => {
  const g = empty(), falling = empty();
  run(g, 0.5); run(falling, 0.5);
  run(g, 0.5, { spit: true }); run(falling, 0.5);
  assert.ok(g.p.size < START_SIZE && g.p.y < falling.p.y - 1);
  run(g, 3, { spit: true });
  assert.equal(g.p.size, 1);
});

test('a blob squashes a creature, and crumbs fall out', () => {
  for (const kind of ['mump', 'pik', 'flopp']) {
    const g = empty();
    g.add(kind, { x: 0, y: 53, y0: 53, mid: 0, amp: 0, r: 0.33, dir: 1, v: 0, lo: 0, hi: 0, speed: 1, phase: 0 });
    run(g, 0.2, { spit: false }); run(g, 0.25, { spit: true });
    assert.equal(g.squashed, 1, kind);
    assert.ok(g.events.some((e) => e.type === 'squash' && e.what === kind));
  }
});

test('landing on a soft creature squashes it, landing on a spiky one hurts', () => {
  const soft = empty(); soft.add('mump', { x: 0, y: 51.5, r: 0.34, dir: 1, v: 0, lo: 0, hi: 0 });
  run(soft, 0.6); assert.equal(soft.squashed, 1); assert.ok(soft.p.size >= START_SIZE);
  const spiky = empty(); spiky.add('pik', { x: 0, y: 51.5, r: 0.33 });
  run(spiky, 0.6); assert.equal(spiky.squashed, 0); assert.equal(spiky.p.size, START_SIZE - HIT_COST);
});

test('too thin for a hit ends the game, and so does the rolling pin', () => {
  const g = empty(); g.p.size = 3; g.add('pik', { x: 0, y: 51.5, r: 0.33 });
  run(g, 0.6); assert.equal(g.state, 'over'); assert.equal(g.cause, 'thin');
  const idle = new Game(3); idle.start(); run(idle, 20);
  assert.equal(idle.cause, 'pin');
});

test('a crumbly lid gives way under Plopp, so nobody gets stuck without clay', () => {
  const g = empty(); g.p.size = 1;
  g.add('block', { x: 0, y: 51, w: 0.9, h: 0.5, worn: 0 });
  run(g, 1.5);
  assert.ok(g.events.some((e) => e.type === 'crumble')); assert.ok(g.p.y > 51.5);
});

test('holding the button after a jump does not spit', () => {
  const g = empty(); g.add('ledge', { x: 0, y: 51, w: 2.4, h: 0.5 }); run(g, 0.6);
  assert.ok(g.p.ground); run(g, 0.4, { spit: true });
  assert.ok(g.p.y < 50.3, 'it jumped'); assert.equal(g.p.size, START_SIZE);
});
