// The page: loads the clay, runs the clock, reads keys and thumbs, and shows the numbers.
// Add ?demo to the address to watch it play itself, ?seed=5 for a certain well.
import * as THREE from 'three';
import { createStage } from '../clay/claystage.js';
import * as view from './scene.js';
import { Game, autopilot, MAX_SIZE, HIT_COST } from './logic.js';
import { makeSound } from './sound.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search);
const demo = q.has('demo'), touch = matchMedia('(pointer: coarse)').matches, sound = makeSound();
const canvas = $('game');
const LAYERS = [['Milk', '#ffe3ea', '#e6f2ff'], ['Peach', '#ffe6d3', '#fff6cf'], ['Mint', '#d3f5e6', '#eaf6ff'], ['Sky', '#d5ebff', '#f1e7ff'], ['Lilac', '#e9dcff', '#ffe5ef'], ['Lemon', '#fff1b8', '#dff7ec']];
const ICON = {
  on: '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="m16 10 4 4m0-4-4 4"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 6v12M16 6v12"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="m8 5 10 7-10 7z"/></svg>',
};
const card = (html, button) => { $('card').hidden = !html; if (html) $('cardText').innerHTML = html; $('go').hidden = !button; if (button) $('go').textContent = button; };
$('clay').innerHTML = '<i></i>'.repeat(MAX_SIZE);
const dots = [...$('clay').children];

let best = 0; try { best = Number(localStorage.getItem('plopp-best')) || 0; } catch { /* storage can be blocked */ }

// ---- The stage
const MAX_PIXELS = touch ? 0.9e6 : 2.2e6;
let quality = 1, renderer, stage;
const size = () => [canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight];
const ratio = () => { const [w, h] = size(); return Math.min(devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h))) * quality; };
const fit = () => { const [w, h] = size(); renderer.setPixelRatio(ratio()); renderer.setSize(w, h, false); stage?.resize(w, h); };
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0); fit();
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));      // let the page say "kneading" first
  const [w, h] = size();
  stage = await createStage(view, { renderer, width: w, height: h });
} catch (e) {
  card(/webgl/i.test(e.message) ? '<h1>No WebGL</h1><p>Plopp is drawn with WebGL, which this browser has turned off. Please try another browser.</p>' : '<h1>The clay is stuck</h1><p>The game could not load. Please reload the page.</p>');
  throw e;
}
new ResizeObserver(fit).observe(canvas);

// ---- The game
const newSeed = () => Number(q.get('seed')) || Math.floor(Math.random() * 1e9);
let game = new Game(newSeed()), paused = false, endShown = false;
const held = { left: false, right: false, spit: false };

const intro = () => card(`<h1>Mind the rolling pin!</h1><p>Spit clay to slow down and to squash what is below. Every blob makes you smaller, crumbs make you bigger.</p><p><small>${touch ? 'Steer with your left thumb. The red button jumps, and spits in the air.' : '<kbd>←</kbd> <kbd>→</kbd> steer &nbsp; <kbd>Space</kbd> jump, and spit in the air'}</small></p>`, 'Play');
const begin = () => {
  if (!demo) sound.unlock();
  if (game.state === 'over') { game = new Game(newSeed()); endShown = false; paintLayer(0); }
  paused = false; game.start(); card(''); $('hud').hidden = false; $('pads').hidden = !touch || demo; icons();
};
const setPause = (on) => {
  if (game.state !== 'playing' || demo || paused === on) return;
  paused = on; icons(); held.left = held.right = held.spit = false;
  on ? card('<h1>Paused</h1><p>The rolling pin waits too.</p>', 'Carry on') : card('');
};
const icons = () => {
  $('mute').innerHTML = sound.muted ? ICON.off : ICON.on; $('mute').ariaLabel = sound.muted ? 'Sound on' : 'Sound off';
  $('pause').innerHTML = paused ? ICON.play : ICON.pause; $('pause').ariaLabel = paused ? 'Carry on' : 'Pause';
};
const paintLayer = (n) => { const [, low, side] = LAYERS[n % LAYERS.length]; document.documentElement.style.setProperty('--low', low); document.documentElement.style.setProperty('--side', side); };
const toast = (text) => { const t = $('toast'); t.textContent = text; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); };
const finish = () => {
  endShown = true;
  const d = game.depth, record = d > best;
  if (record) { best = d; try { localStorage.setItem('plopp-best', best); } catch { /* blocked */ } }
  if (demo) return setTimeout(begin, 1200);
  setTimeout(() => card(`<h1>${game.cause === 'pin' ? 'Rolled flat!' : 'Spread too thin!'}</h1><p><b>${d} cm</b> deep, ${game.squashed} squashed.<br>${record ? 'Your deepest yet!' : `Your deepest: ${best} cm`}</p>`, 'Again'), 650);
};

// ---- Input
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'spit', ArrowUp: 'spit', KeyW: 'spit', ArrowDown: 'spit', KeyS: 'spit' };
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Enter' && e.target.closest?.('.credits a')) return;      // Enter follows a link
  if (e.code === 'KeyM' && !e.repeat) { sound.toggle(); icons(); return; }
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { setPause(!paused); return; }
  const k = KEYS[e.code];
  const cardUp = !$('go').hidden && !$('card').hidden;
  if (cardUp && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); if (!e.repeat) go(); return; }
  if (!k || demo) return;
  e.preventDefault(); sound.unlock(); held[k] = true;
});
addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) { held[k] = false; e.preventDefault(); } });
const go = () => { sound.unlock(); paused ? setPause(false) : begin(); document.activeElement?.blur?.(); };
$('go').addEventListener('click', go);
$('pause').addEventListener('click', (e) => { setPause(!paused); e.currentTarget.blur(); });
$('mute').addEventListener('click', (e) => { sound.toggle(); sound.unlock(); icons(); e.currentTarget.blur(); });
addEventListener('blur', () => { held.left = held.right = held.spit = false; setPause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); });
addEventListener('contextmenu', (e) => e.preventDefault());

// The credits open in a new tab. Where a site shows the game in a frame that may not open one, the address is copied instead.
const copy = (text) => {
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed either */ }
  t.remove(); return ok;
};
let noteTimer = 0;
$('credits').addEventListener('click', (e) => {
  const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (e.defaultPrevented) return a.blur();       // GameHunt opens links in its games itself
  e.preventDefault();
  let tab = null; try { tab = window.open(a.href, '_blank'); } catch { /* blocked */ }
  if (tab) tab.opener = null;
  else {
    const n = $('copied'); n.textContent = copy(a.href) ? 'link copied' : a.href.replace('https://', ''); n.classList.add('show');
    clearTimeout(noteTimer); noteTimer = setTimeout(() => { n.classList.remove('show'); n.textContent = ''; }, 1800);
  }
  a.blur();
});

// Thumbs: a finger may slide from one button to the next without letting go.
const fingers = new Map();
const press = () => {
  const on = new Set(fingers.values());
  for (const b of document.querySelectorAll('.pads button')) { const down = on.has(b.dataset.do); b.classList.toggle('down', down); held[b.dataset.do] = down; }
};
const under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.pads button')?.dataset.do;
$('pads').addEventListener('pointerdown', (e) => { sound.unlock(); const d = under(e); if (d) { e.target.releasePointerCapture?.(e.pointerId); fingers.set(e.pointerId, d); press(); } });
addEventListener('pointermove', (e) => { if (!fingers.has(e.pointerId)) return; const d = under(e); if (d && (d === 'spit') === (fingers.get(e.pointerId) === 'spit')) { fingers.set(e.pointerId, d); press(); } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (fingers.delete(e.pointerId)) press(); });

// ---- The clock. Moves are smooth; the clay's surface changes 12 times a second, as in stop motion.
let last = performance.now(), late = [], depthShown = -1, sizeShown = -1;
const frame = (now) => {
  requestAnimationFrame(frame);
  const dt = Math.min(Math.max(0, now - last) / 1000, 0.1); last = now;
  if (document.hidden) return;
  // Too slow for this device? Draw fewer pixels, a step at a time.
  late.push(dt > 0.027); if (late.length > 50) { if (late.filter(Boolean).length > 28 && quality > 0.5) { quality *= 0.82; fit(); } late = []; }

  if (!paused) {
    game.advance(dt, demo ? autopilot(game) : { axis: (held.right ? 1 : 0) - (held.left ? 1 : 0), spit: held.spit });
    for (const e of game.events) {
      stage.live.tell(e); sound.play(e);
      if (e.type === 'layer') { paintLayer(e.n); toast(LAYERS[e.n % LAYERS.length][0]); }
    }
    game.events.length = 0;
  }
  stage.clock.tick(dt);
  stage.live.draw(game, paused ? 0 : dt);
  renderer.shadowMap.needsUpdate = true;
  stage.redraw();

  if (game.depth !== depthShown) $('depth').textContent = depthShown = game.depth;
  if (game.p.size !== sizeShown) { sizeShown = game.p.size; dots.forEach((d, i) => d.classList.toggle('on', i < sizeShown)); $('clay').classList.toggle('low', sizeShown <= HIT_COST); $('clay').ariaLabel = `Clay left: ${sizeShown} of ${MAX_SIZE}`; }
  if (game.state === 'over' && !endShown) finish();
};
icons(); demo ? begin() : intro();
requestAnimationFrame(frame);
window.plopp = { get game() { return game; }, get quality() { return quality; }, stage };
