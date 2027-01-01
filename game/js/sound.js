// Every sound is made here with the Web Audio API: no files to load. It starts with the first press, as browsers ask.
export function makeSound() {
  let ac = null, out = null, noise = null, muted = false, step = 0, lastCrumb = 0;
  try { muted = localStorage.getItem('plopp-muted') === '1'; } catch { /* storage can be blocked */ }

  const unlock = () => {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  };
  // A note that slides from one pitch to another.
  const tone = (from, to, dur, vol = 0.3, type = 'sine', wait = 0) => {
    if (!ac || muted) return;
    const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
  };
  // A short wet slap of filtered noise.
  const slap = (freq, dur, vol = 0.3, wait = 0) => {
    if (!ac || muted) return;
    const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.3, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.2, dur + 0.02);
  };
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
  const play = {
    start: () => tone(300, 620, 0.16, 0.25),
    jump: () => tone(240, 520, 0.14, 0.22),
    spit: () => { tone(430, 130, 0.1, 0.26); slap(1400, 0.05, 0.1); },
    empty: () => tone(150, 110, 0.07, 0.12, 'triangle'),
    splat: () => slap(900, 0.09, 0.18),
    land: (e) => { tone(170, 70, 0.12, 0.14 + e.hard * 0.16); slap(500, 0.08, 0.1 * e.hard); },
    // Crumbs eaten one after another climb a scale.
    crumb: () => {
      const now = ac ? ac.currentTime : 0; step = now - lastCrumb < 0.9 ? Math.min(step + 1, SCALE.length - 1) : 0; lastCrumb = now;
      const f = 523 * 2 ** (SCALE[step] / 12); tone(f, f * 1.01, 0.18, 0.16, 'triangle');
    },
    squash: () => { slap(1100, 0.16, 0.4); tone(320, 90, 0.18, 0.28); },
    crumble: () => { slap(2200, 0.1, 0.22); slap(1500, 0.12, 0.18, 0.05); },
    hurt: () => { tone(300, 80, 0.3, 0.32, 'triangle'); slap(700, 0.2, 0.25); },
    layer: () => [0, 4, 7, 12].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 0.28, 0.14, 'triangle', i * 0.08)),
    over: (e) => { if (e.cause === 'pin') slap(400, 0.5, 0.6); tone(260, 55, 0.6, 0.32, 'triangle'); },
  };
  return {
    unlock,
    play: (e) => play[e.type]?.(e),
    get muted() { return muted; },
    toggle() { muted = !muted; if (out) out.gain.value = muted ? 0 : 0.5; try { localStorage.setItem('plopp-muted', muted ? '1' : '0'); } catch { /* blocked */ } },
  };
}
