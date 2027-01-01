// "A lump of coral clay falls down a bright well of pastel clay, with a rolling pin close behind."
// The clay view. It only draws: the rules live in logic.js. Every shape is sculpted once, in code, and cloned.
import { HALF, PIN_RADIUS, radiusOf } from './logic.js';

export const meta = {
  size: [720, 1280], fps: 12, loop: false, still: 0, light: 'snow',
  set: { size: 8, sweep: false, lampSize: 0, shadowSize: 8 },
  lens: { focus: 0.52, band: 0.34, blur: 1.6, vignette: 0, grain: 0.015, clear: true },
};

const CORAL = 0xff6f52;
// pink, mint, lemon, sky, lilac, peach
const PASTEL = [0xffa3bb, 0x8fe0bd, 0xffdc6b, 0x8ecbf5, 0xc5abf2, 0xffbd8f];
const WALL = 0.86;                  // height of one lump of the wall
const hash = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function build({ THREE, kit, scene, camera, set, aspect }) {
  const { sd, op, piece, eye, clay, bead } = kit;
  set.backdrop.visible = false;
  set.key.shadow.mapSize.set(1024, 1024);
  set.key.position.set(-5, 9, 11);

  // The page's white gradient shows through the canvas; this sheet only catches the shadows on it.
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: 0x8a6fb0, opacity: 0.17 }));
  paper.position.z = -0.95; paper.receiveShadow = true; scene.add(paper);

  const tinted = (c, o = {}) => clay(c, { vertexColors: true, scale: 3, detail: 1.5, prints: 0.8, boil: 0.006, fast: true, ...o });
  const mats = PASTEL.map((c) => tinted(c));
  const coral = tinted(CORAL);
  const bodyMat = tinted(CORAL, { scale: 2, boil: 0.012, detail: 1 });
  const cream = tinted(0xfff6e6);

  // ---- Shapes
  const stones = [0, 1, 2].map((k) => piece(op.blend(0.2, sd.ellipsoid(0, 0, 0, 0.62, 0.43 + k * 0.03, 0.5), sd.ellipsoid(0.18 - k * 0.16, 0.08, 0.16, 0.36, 0.3, 0.34)),
    [-0.8, -0.65, -0.7, 0.8, 0.65, 0.7], mats[0], { seed: 10 + k, lumps: 1.3, dents: 3, detail: 26, floor: null }).geometry);
  const slab = {}, icing = {};
  [1.6, 2.4, 3.2].forEach((w, k) => {
    slab[w] = piece(sd.box(0, 0, 0, w / 2, 0.25, 0.48, 0.17), [-w / 2 - 0.12, -0.38, -0.62, w / 2 + 0.12, 0.38, 0.62], mats[0], { seed: 20 + k, lumps: 0.8, dents: 4, detail: 30, floor: null }).geometry;
    const drips = []; for (let x = -w / 2 + 0.22, i = 0; x < w / 2 - 0.1; x += 0.3, i++) drips.push(sd.capsule([x, 0.19, 0.44], [x, 0.14 - hash(i, k) * 0.26, 0.5], 0.1, 0.085));
    icing[w] = piece(op.blend(0.07, sd.box(0, 0.22, 0, w / 2 + 0.03, 0.075, 0.51, 0.07), ...drips), [-w / 2 - 0.14, -0.3, -0.66, w / 2 + 0.14, 0.4, 0.7], mats[0], { seed: 25 + k, lumps: 0.5, dents: 0, detail: 32, floor: null }).geometry;
  });
  const crumbly = piece(op.blend(0.05, ...[[-0.27, 0.07], [0.02, 0.1], [0.28, 0.05], [-0.16, -0.12], [0.15, -0.11]].map(([x, y], i) => sd.sphere(x, y, (i % 2) * 0.12, 0.17))),
    [-0.52, -0.36, -0.3, 0.52, 0.36, 0.42], cream, { seed: 31, lumps: 1, dents: 0, detail: 38, floor: null });
  const ball = piece(sd.sphere(0, 0, 0, 0.13), [-0.18, -0.18, -0.18, 0.18, 0.18, 0.18], coral, { seed: 32, lumps: 1, dents: 1, detail: 60, floor: null });
  const pancake = piece(sd.ellipsoid(0, 0, 0, 0.46, 0.09, 0.36), [-0.6, -0.2, -0.5, 0.6, 0.2, 0.5], coral, { seed: 33, lumps: 1.2, dents: 2, detail: 34, floor: null });
  const dark = new THREE.MeshStandardMaterial({ color: 0x5a2a33, roughness: 0.8 });
  const cheekMat = clay(0xff9fb0, { detail: 0.5, prints: 0, boil: 0.002 });
  const cheekGeo = new THREE.SphereGeometry(1, 16, 12), mouthGeo = new THREE.SphereGeometry(1, 20, 14);
  const addEyes = (g, r, dx, y, z) => { const both = [-1, 1].map((s) => { const e = eye(r, { pupilSize: 0.6 }); e.position.set(s * dx, y, z); g.add(e); return e; }); g.userData.eyes = both; return both; };

  // ---- Plopp: a soft drop with a curl on top and two stubby feet. One unit is his radius.
  const plopp = new THREE.Group(), body = new THREE.Group(); plopp.add(body); scene.add(plopp);
  body.add(piece(op.blend(0.22, sd.ellipsoid(0, -0.06, 0, 0.98, 0.92, 0.86), sd.coil([[0, 0.7, 0], [0.04, 1.02, 0], [0.2, 1.2, 0.02], [0.36, 1.14, 0.03]], 0.27, 0.1),
    sd.ellipsoid(-0.42, -0.86, 0.2, 0.28, 0.18, 0.34), sd.ellipsoid(0.42, -0.86, 0.2, 0.28, 0.18, 0.34), sd.capsule([-0.8, -0.1, 0.2], [-1.1, -0.28, 0.3], 0.2, 0.15), sd.capsule([0.8, -0.1, 0.2], [1.1, -0.28, 0.3], 0.2, 0.15)),
    [-1.45, -1.25, -1.1, 1.45, 1.5, 1.2], bodyMat, { seed: 3, lumps: 0.8, dents: 3, flats: 8, detail: 24, floor: null }));
  addEyes(body, 0.27, 0.34, 0.16, 0.76);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(cheekGeo, cheekMat); c.scale.set(0.16, 0.1, 0.06); c.position.set(s * 0.6, -0.16, 0.7); c.rotation.y = s * 0.6; body.add(c); }
  const mouth = new THREE.Mesh(mouthGeo, dark); mouth.position.set(0, -0.24, 0.83); body.add(mouth);

  // ---- The creatures
  const mump = new THREE.Group();                                     // a dumpling that walks up and down
  mump.add(piece(op.blend(0.08, sd.ellipsoid(0, 0.02, 0, 0.37, 0.29, 0.32), sd.sphere(0, 0.28, 0, 0.1), sd.ellipsoid(-0.17, -0.25, 0.08, 0.11, 0.07, 0.14), sd.ellipsoid(0.17, -0.25, 0.08, 0.11, 0.07, 0.14)),
    [-0.5, -0.4, -0.45, 0.5, 0.48, 0.45], tinted(0x57cfa0), { seed: 41, dents: 2, detail: 50, floor: null }));
  addEyes(mump, 0.095, 0.13, 0.07, 0.28);
  const mumpMouth = new THREE.Mesh(mouthGeo, dark); mumpMouth.scale.set(0.07, 0.022, 0.03); mumpMouth.position.set(0, -0.08, 0.31); mump.add(mumpMouth);

  const pik = new THREE.Group();                                      // prickly all over: never land on this one
  const spikes = []; for (let i = 0; i < 22; i++) { const y = 1 - (i + 0.5) / 11, q = Math.sqrt(1 - y * y), a = i * 2.4, d = [Math.cos(a) * q, y, Math.sin(a) * q]; if (d[2] > 0.72) continue; spikes.push(sd.capsule(d.map((v) => v * 0.2), d.map((v) => v * 0.44), 0.085, 0.022)); }
  pik.add(piece(op.blend(0.03, sd.sphere(0, 0, 0, 0.25), ...spikes), [-0.52, -0.52, -0.52, 0.52, 0.52, 0.52], tinted(0x7a5bd0), { seed: 42, lumps: 0.3, dents: 0, detail: 56, floor: null }));
  addEyes(pik, 0.085, 0.1, 0.03, 0.23);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.1, 4, 8), dark); b.position.set(s * 0.1, 0.135, 0.3); b.rotation.z = Math.PI / 2 - s * 0.45; pik.add(b); }

  const flopp = new THREE.Group();                                    // flaps about on two big ears
  flopp.add(piece(op.blend(0.08, sd.ellipsoid(0, 0, 0, 0.3, 0.3, 0.27), sd.drop(0, -0.24, 0, 0.12, 0.03, -0.01)), [-0.42, -0.5, -0.4, 0.42, 0.42, 0.4], tinted(0x58b4f0), { seed: 43, dents: 2, detail: 50, floor: null }));
  const wingMat = tinted(0xaadcff), wing = (s) => piece(sd.ellipsoid(s * 0.24, 0, 0, 0.27, 0.05, 0.16), [s > 0 ? -0.1 : -0.6, -0.12, -0.24, s > 0 ? 0.6 : 0.1, 0.12, 0.24], wingMat, { seed: 44 + s, lumps: 0.6, dents: 1, detail: 50, floor: null });
  const wl = new THREE.Group(), wr = new THREE.Group(); wl.add(wing(-1)); wr.add(wing(1)); wl.position.set(-0.22, 0.1, 0); wr.position.set(0.22, 0.1, 0);
  const wings = new THREE.Group(); wings.name = 'wings'; wings.add(wl, wr); flopp.add(wings);
  addEyes(flopp, 0.1, 0.12, 0.05, 0.23);

  // ---- The rolling pin, with coloured bands so one can see it turn
  const pin = new THREE.Group(), roll = new THREE.Group(); pin.add(roll); scene.add(pin);
  const barrel = piece(op.rotateZ(sd.cylinder(0, 0, 0, PIN_RADIUS, HALF - 0.12, 0.16), Math.PI / 2), [-HALF, -0.95, -0.95, HALF, 0.95, 0.95], 0xffffff,
    { seed: 50, lumps: 0.7, dents: 5, detail: 15, floor: null, material: { scale: 2.5, fast: true }, paint: (x, y, z) => { const a = Math.atan2(y, z) + x * 1.1, s = Math.sin(a * 3); return s > 0.25 ? 0xffb9a0 : 0xffe9cf; } });
  roll.add(barrel);
  for (const s of [-1, 1]) { const h = piece(op.rotateZ(sd.cylinder(0, 0, 0, 0.24, 0.5, 0.16), Math.PI / 2), [-0.6, -0.32, -0.32, 0.6, 0.32, 0.32], coral, { seed: 52 + s, detail: 24, floor: null }); h.position.x = s * (HALF + 0.3); roll.add(h); }

  // ---- The name in clay letters, over the place where the fall begins
  const title = kit.text('PLOPP', [CORAL, PASTEL[2], 0x6fd3a8, 0x74bdf2, 0xb795ee], { size: 0.86, style: 'puffy', weight: 0.13, seed: 4 });
  title.position.set(0, 1.15, 0); scene.add(title);

  // ---- The walls and the paper dots, made where the camera is
  const chunks = new Map();
  const dotGeo = new THREE.CircleGeometry(1, 40), dotMats = PASTEL.map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false }));
  const makeChunk = (i) => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(stones[Math.floor(hash(i, s + 2) * 3)], mats[Math.floor(hash(i, s + 5) * 3) * 2 + (i & 1)]);
      m.position.set(s * (HALF + 0.5 + hash(i, s + 9) * 0.1), -i * WALL, -0.1); m.rotation.set(0, hash(i, s + 11) * 0.6 - 0.3 + (s > 0 ? Math.PI : 0), (hash(i, s + 13) - 0.5) * 0.3);
      m.castShadow = m.receiveShadow = true; g.add(m);
    }
    if (i % 2 === 0) { const d = new THREE.Mesh(dotGeo, dotMats[Math.floor(hash(i, 21) * 6)]); d.scale.setScalar(0.25 + hash(i, 22) * 0.8); d.position.set((hash(i, 23) - 0.5) * 16, -i * WALL, -1); g.add(d); }
    scene.add(g); chunks.set(i, g);
  };

  // ---- Things that come and go. Clones share their shapes and colours, so making one is cheap.
  const shown = new Map();
  let spat = bodyMat;               // the colour of the blob that was spat last
  const make = {
    ledge: (e) => { const g = new THREE.Group(), c = Math.floor(hash(e.id, 1) * 6); for (const [geo, m] of [[slab[e.w], mats[c]], [icing[e.w], hash(e.id, 2) < 0.4 ? cream : mats[(c + 1 + Math.floor(hash(e.id, 3) * 4)) % 6]]]) { const p = new THREE.Mesh(geo, m); p.castShadow = p.receiveShadow = true; g.add(p); } return g; },
    block: () => crumbly.clone(),
    crumb: (e) => { const m = ball.clone(); m.material = e.hue === 6 ? coral : mats[e.hue]; return m; },
    pellet: () => { const m = ball.clone(); m.material = spat; return m; },
    mump: () => mump.clone(), pik: () => pik.clone(), flopp: () => flopp.clone(),
  };

  // ---- Bits that fly off, and pancakes left where something was squashed
  const bits = Array.from({ length: 36 }, () => { const m = ball.clone(); m.visible = false; m.castShadow = false; scene.add(m); return { m, life: 0 }; });
  const cakes = Array.from({ length: 6 }, () => { const m = pancake.clone(); m.visible = false; scene.add(m); return { m, life: 0 }; });
  let bitN = 0, cakeN = 0;
  const burst = (x, y, n, mat, push = 3) => { for (let i = 0; i < n; i++) { const b = bits[bitN++ % bits.length], a = (i / n) * Math.PI * 2 + Math.random(); b.life = b.full = 0.45 + Math.random() * 0.25; b.m.material = mat; b.m.visible = true; b.m.position.set(x, -y, 0.3); b.vx = Math.cos(a) * push * (0.5 + Math.random() * 0.6); b.vy = Math.sin(a) * push * 0.7 + 2; b.s = 0.4 + Math.random() * 0.6; } };
  const COLOUR = { mump: mump.children[0].material, pik: pik.children[0].material, flopp: flopp.children[0].material };

  // Crumbs he eats stay on him as spots of their own colour, and the newest is the first to be spat out again.
  const SPOTS = [[-0.62, 0.3, 0.55], [0.66, 0.28, 0.52], [0.06, 0.62, 0.55], [-0.5, -0.5, 0.58], [0.5, -0.5, 0.58], [0, -0.62, 0.6], [-0.34, 0.66, 0.42], [0.4, 0.62, 0.42]];
  const stuck = [], spotGeo = new THREE.SphereGeometry(1, 16, 12), spotMats = PASTEL.map((c) => clay(c, { detail: 1, prints: 0, boil: 0.004 }));
  const spots = SPOTS.map(([x, y, z], i) => { const m = new THREE.Mesh(spotGeo, spotMats[0]); m.position.set(x, y, z); m.lookAt(x * 2, y * 2, z * 2); const r = 0.13 + (i % 3) * 0.025; m.scale.set(r, r * 0.9, 0.07); m.visible = false; body.add(m); return m; });
  let camY = 0, shake = 0, spitting = 0, squashT = 9, asp = aspect, flat = 0, grown = null, lastGame = null;

  const view = () => {
    const tall = asp < 0.8;
    const wide = 2 * HALF + (tall ? 1.0 : 2.2), high = tall ? 9.2 : 9.6;
    const sh = shake > 0 ? shake * 0.25 : 0;
    kit.frame(camera, asp, { target: [(Math.random() - 0.5) * sh, camY + (Math.random() - 0.5) * sh, 0], dir: [0, 0.1, 1], width: wide, height: high, fov: 26, tallFov: 30 });
    set.root.position.y = camY; paper.position.y = camY;
  };

  return {
    resize(a) { asp = a; view(); },
    update() {},                     // the page calls draw() itself, on every refresh: the play is smooth, the clay is on twos

    /** Show what just happened. */
    tell(e) {
      if (e.type === 'spit') { spitting = 0.16; const c = stuck.pop(); spat = c === undefined ? bodyMat : mats[c]; burst(e.x, e.y, 2, spat, 1.2); }
      else if (e.type === 'land') { squashT = 0; if (e.hard > 0.6) burst(e.x, e.y, 4, bodyMat, 1.6); }
      else if (e.type === 'splat') burst(e.x, e.y, 4, bodyMat, 1.8);
      else if (e.type === 'crumble') burst(e.x, e.y, 9, cream, 2.6);
      else if (e.type === 'crumb') { if (e.hue < 6) { stuck.push(e.hue); if (stuck.length > SPOTS.length) stuck.shift(); } }
      else if (e.type === 'squash') { const c = cakes[cakeN++ % cakes.length]; c.life = 0.7; c.m.visible = true; c.m.material = COLOUR[e.what]; c.m.position.set(e.x, -e.y - 0.2, 0); burst(e.x, e.y, 9, COLOUR[e.what], 3.4); shake = Math.max(shake, 0.35); }
      else if (e.type === 'hurt') { shake = 1; burst(e.x, e.y, 12, bodyMat, 4); }
      else if (e.type === 'over') { shake = 1; if (e.cause === 'thin') burst(e.x, e.y, 24, bodyMat, 4.5); }
    },

    draw(game, dt, look = 0) {
      const p = game.p, t = game.t, twos = Math.floor(t * 12) / 12, over = game.state === 'over';
      if (game !== lastGame) { lastGame = game; camY = -p.y - 0.95; stuck.length = 0; flat = 0; shake = 0; grown = null; for (const b of [...bits, ...cakes]) { b.life = 0; b.m.visible = false; } }

      // The camera runs ahead of a fall, so there is time to see what comes.
      const goal = game.state === 'ready' ? -p.y - 0.95 : -p.y - 1.7 - Math.max(0, p.vy) * 0.16;
      camY += (goal - camY) * (1 - Math.exp(-dt * 7));
      shake = Math.max(0, shake - dt * 3.2);

      const mid = Math.round(-camY / WALL);
      for (let i = mid - 9; i <= mid + 9; i++) if (!chunks.has(i)) makeChunk(i);
      for (const [i, g] of chunks) if (Math.abs(i - mid) > 10) { scene.remove(g); chunks.delete(i); }
      title.visible = camY > -12;
      title.children.forEach((l, i) => { l.rotation.z = Math.sin(twos * 2 + i) * 0.05; });

      // Plopp
      const size = radiusOf(p.size); grown = grown === null ? size : grown + (size - grown) * Math.min(1, dt * 14);
      spitting = Math.max(0, spitting - dt); squashT += dt;
      spots.forEach((m, i) => { m.visible = i < stuck.length; if (m.visible) m.material = spotMats[stuck[i]]; });
      plopp.visible = !(over && game.cause === 'thin') && !(p.hurt > 0 && Math.floor(t * 14) % 2 === 0);
      plopp.position.set(p.x, -p.y, 0); plopp.scale.setScalar(grown);
      let s = p.ground ? 1 + Math.sin(twos * 5) * 0.03 : 1 + Math.min(0.28, Math.abs(p.vy) * 0.03);
      if (squashT < 0.22) s = 0.68 + squashT * 1.45;
      if (spitting > 0) s = 0.84;
      if (over && game.cause === 'pin') { flat = Math.min(1, flat + dt * 7); s = 1 - flat * 0.84; plopp.position.y = -p.y - grown * 0.8 * flat; plopp.position.z = 0.75 * flat; const room = Math.max(0, HALF - grown * 2.6); plopp.position.x += (Math.max(-room, Math.min(room, p.x)) - p.x) * flat; }
      kit.squash(body, s);
      body.rotation.y += ((p.face * 0.34 + look * 0.1) - body.rotation.y) * Math.min(1, dt * 12);
      body.rotation.z = -p.vx * 0.045;
      const blink = (twos % 3.1) < 0.1 && !over ? 0.12 : 1, open = spitting > 0 ? 1 : p.vy > 6 ? 0.6 : 0;
      mouth.scale.set(0.15 + open * 0.03, 0.05 + open * 0.17, 0.08);
      for (const e of body.userData.eyes) { e.scale.y = blink; e.rotation.x = clampLook(p.vy * 0.06); e.rotation.y = p.vx * 0.05; }

      // Everything else
      const seen = new Set();
      for (const e of game.ents) {
        if (e.dead || Math.abs(e.y + camY) > 8.5) continue;
        seen.add(e.id);
        let m = shown.get(e.id);
        if (!m) { m = make[e.kind](e); shown.set(e.id, m); scene.add(m); }
        m.position.set(e.x, -e.y, 0);
        if (e.kind === 'crumb' && !e.loose) { m.position.y += Math.sin(twos * 4 + e.id) * 0.04; m.rotation.y = twos + e.id; }
        else if (e.kind === 'block') { m.rotation.z = e.worn ? Math.sin(twos * 60) * 0.06 : 0; m.position.x += e.worn ? Math.sin(twos * 90) * 0.03 : 0; }
        else if (e.kind === 'pellet') kit.squash(m, 1.5);
        else if (e.kind === 'mump') { m.rotation.y = e.dir * 0.5; m.rotation.z = Math.sin(twos * 11 + e.id) * 0.1; kit.squash(m, 1 + Math.sin(twos * 22 + e.id) * 0.06); }
        else if (e.kind === 'pik') { m.rotation.z = Math.sin(twos * 3 + e.id) * 0.16; m.scale.setScalar(1 + Math.sin(twos * 6 + e.id) * 0.04); }
        else if (e.kind === 'flopp') { m.rotation.y = e.dir * 0.35; const f = Math.sin(twos * 17 + e.id) * 0.6, [a, b] = m.getObjectByName('wings').children; a.rotation.z = -f; b.rotation.z = f; }
      }
      for (const [id, m] of shown) if (!seen.has(id)) { scene.remove(m); shown.delete(id); }

      for (const b of bits) if (b.life > 0) { b.life -= dt; b.vy -= 13 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.scale.setScalar(Math.max(0.01, b.s * Math.min(1, b.life / b.full * 2))); b.m.visible = b.life > 0; }
      for (const c of cakes) if (c.life > 0) { c.life -= dt; const k = Math.min(1, c.life * 4); c.m.scale.set(1.1 * k + 0.01, k + 0.01, 1.1 * k + 0.01); c.m.visible = c.life > 0; }

      pin.position.y = -game.pin.y; pin.position.z = 0.1; roll.rotation.x = Math.floor(game.pin.turn * 14) / 14;
      view();
    },
  };
}
const clampLook = (v) => Math.max(-0.45, Math.min(0.55, v));
