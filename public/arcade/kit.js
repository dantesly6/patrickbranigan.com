// Shared parts for the ?arcade=<name> prototypes (round arcade-1): math, juice, sound, the score.
// Each world (lumen.js, burner.js, ...) is an ES module whose default export is create(host), returning:
//   overAfter            ms from the crash to the Over card
//   ui                   colours for the shell's cards on this world: { ink, over, btn, btnInk, btn2 }
//   size(w, h, dpr)      the canvas changed size (CSS px)
//   reset(lead)          a new run; lead = the field starts empty (gates just off the right edge)
//   flap(auto)           one tap (auto = the autopilot's)
//   auto()               autopilot: should it tap now? (the shell asks only in the preview)
//   step(k, mode)        advance k 60ths of a second; returns { pass, hit }
//   crash()              the run just ended on a hit
//   draw(mode, score, best)
//   audio(on), mute(on)  sound starts after a takeover (a user gesture) and stops on Back
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const smooth = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
// frame-rate independent ease: r is the share covered per 60th of a second
export const toward = (v, t, r, k) => v + (t - v) * (1 - Math.pow(1 - r, k));
// a damped spring, stepped in k 60ths: s = { x, v }, toward t with stiffness and damping per 60th
export function spring(s, t, stiff, damp, k) {
  const n = Math.max(1, Math.ceil(k / .5)), dt = k / n;
  for (let i = 0; i < n; i++) { s.v += (t - s.x) * stiff * dt; s.v *= Math.pow(damp, dt); s.x += s.v * dt; }
  return s.x;
}
// seeded random, for layouts that repeat
export function rng(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// smooth 1D value noise, period 256
const P = (() => { const r = rng(7), p = new Float32Array(256); for (let i = 0; i < 256; i++) p[i] = r() * 2 - 1; return p; })();
export function noise1(x) { const i = Math.floor(x), f = x - i, a = P[i & 255], b = P[(i + 1) & 255]; return a + (b - a) * f * f * (3 - 2 * f); }

// colours as [r, g, b]
export const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// juice: hit-stop, screen shake (trauma squared, so small hits stay small) and a flash. Reduced motion: no shake, no flash.
export function juice(reduced) {
  const J = {
    trauma: 0, flash: 0, tint: '255,255,255', stop: 0, t: 0,
    hit(trauma, flash = 0, stopMs = 0, tint = '255,255,255') {
      J.stop = Math.max(J.stop, stopMs);
      if (reduced) return;
      J.trauma = Math.min(1, J.trauma + trauma); J.flash = Math.max(J.flash, flash); J.tint = tint;
    },
    // the step to use this frame: 0 while a hit-stop holds
    tick(k) {
      const ms = k * 1000 / 60; J.t += ms;
      J.trauma = Math.max(0, J.trauma - ms / 650); J.flash = Math.max(0, J.flash - ms / 260);
      if (J.stop > 0) { J.stop -= ms; return 0; }
      return k;
    },
    shake(px) {
      if (!J.trauma) return [0, 0];
      const s = J.trauma * J.trauma * px, t = J.t / 1000;
      return [s * (Math.sin(t * 71) * .6 + Math.sin(t * 43.7 + 1) * .4), s * (Math.sin(t * 59.3 + 2) * .6 + Math.sin(t * 31.1) * .4)];
    },
    drawFlash(g, w, h) { if (J.flash > .001) { g.fillStyle = `rgba(${J.tint},${Math.min(1, J.flash)})`; g.fillRect(0, 0, w, h); } },
    reset() { J.trauma = J.flash = J.stop = 0; },
  };
  return J;
}

// a pool of simple particles; worlds draw them their own way
export function particles() {
  const L = [];
  return {
    list: L,
    add(p) { L.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, life: 1, age: 0, size: 2 }, p)); if (L.length > 600) L.shift(); },
    step(k) {
      for (let i = L.length - 1; i >= 0; i--) {
        const p = L[i]; p.age += k / 60;
        if (p.age >= p.life) { L.splice(i, 1); continue; }
        const d = Math.pow(p.drag, k);
        p.vy += p.g * k; p.vx *= d; p.vy *= d; p.x += p.vx * k; p.y += p.vy * k;
        if (p.spin) p.a = (p.a || 0) + p.spin * k;
      }
    },
    clear() { L.length = 0; },
  };
}

// sound: one AudioContext made on the first takeover (a user gesture), a world's graph built into `out`,
// a mute that persists (pb-arcade-mute), and silence while the tab is hidden.
export function sound(build) {
  let ctx = null, bus = null, made = {}, live = false, muted = false, nb = null;
  try { muted = localStorage.getItem('pb-arcade-mute') === '1'; } catch (e) {}
  const S = {
    ctx: null, out: null,
    get on() { return !!ctx && live && !muted && ctx.state === 'running'; },
    get live() { return !!ctx && live; },
    get muted() { return muted; },
    start() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .2;
        bus = ctx.createGain(); bus.gain.value = 0;
        const out = ctx.createGain(); out.connect(bus); bus.connect(comp); comp.connect(ctx.destination);
        S.ctx = ctx; S.out = out;
        made = (build && build(ctx, out, S)) || {};
      }
      if (ctx.state !== 'running') ctx.resume();
      live = true; level(); made.start && made.start();
    },
    stop() { if (!ctx) return; live = false; level(); made.stop && made.stop(); setTimeout(() => { if (!live && ctx.state === 'running') ctx.suspend(); }, 400); },
    mute(b) { muted = b; try { localStorage.setItem('pb-arcade-mute', b ? '1' : '0'); } catch (e) {} if (ctx && !b && live && ctx.state !== 'running') ctx.resume(); level(); },
    now() { return ctx ? ctx.currentTime : 0; },
    noise() {
      if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      return nb;
    },
    // a pitched blip: oscillator with an exponential glide and a fast attack, exponential decay
    tone({ type = 'sine', f = 440, f1 = 0, at = 0, a = .004, d = .25, g = .2, to = S.out, detune = 0, wave = null }) {
      if (!S.on) return;
      const t = Math.max(ctx.currentTime, at || 0), o = ctx.createOscillator(), e = ctx.createGain();
      if (wave) o.setPeriodicWave(wave); else o.type = type;
      o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d);
      o.detune.value = detune;
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + d);
      o.connect(e); e.connect(to); o.start(t); o.stop(t + a + d + .05);
      return o;
    },
    // a burst of filtered noise
    hiss({ at = 0, a = .005, d = .2, g = .2, type = 'bandpass', f = 1200, f1 = 0, q = 1, to = S.out, rate = 1 }) {
      if (!S.on) return;
      const t = Math.max(ctx.currentTime, at || 0), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), e = ctx.createGain();
      s.buffer = S.noise(); s.playbackRate.value = rate; s.loop = true;
      fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + a + d);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + a + d);
      s.connect(fl); fl.connect(e); e.connect(to); s.start(t, Math.random() * 1.5); s.stop(t + a + d + .05);
    },
    // a simple echo send: returns a node to connect into
    echo(time = .24, fb = .35, cut = 2400, to = S.out) {
      const i = ctx.createGain(), dl = ctx.createDelay(1), f = ctx.createGain(), lp = ctx.createBiquadFilter();
      dl.delayTime.value = time; f.gain.value = fb; lp.type = 'lowpass'; lp.frequency.value = cut;
      i.connect(dl); dl.connect(lp); lp.connect(f); f.connect(dl); lp.connect(to);
      return i;
    },
    // a generated reverb
    verb(sec = 2.2, decay = 2.5, to = S.out) {
      const c = ctx.createConvolver(), n = ctx.sampleRate * sec, b = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
      c.buffer = b; c.connect(to); return c;
    },
  };
  function level() {
    if (!ctx) return;
    const t = ctx.currentTime, on = live && !muted && !document.hidden;
    bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(on ? 1 : 0, t, on ? .12 : .05);
  }
  document.addEventListener('visibilitychange', level);
  return S;
}

// the score: big and centred while you play, with a pop on each gap; a small label on the autopilot preview
export function scorer() {
  let shown = -1, pop = 0, last = 0;
  return {
    draw(g, w, h, mode, score, { font = '600 {px}px "General Sans", system-ui, sans-serif', ink = '#fff', shade = 'rgba(0,0,0,.35)', glow = 0, glowColor = ink, top = 0, alpha = 1, label = '500 {px}px "General Sans", system-ui, sans-serif' } = {}) {
      const now = performance.now(), dt = Math.min(50, now - (last || now)); last = now;
      if (score !== shown) { if (score > shown && shown >= 0 && mode === 'you') pop = 1; shown = score; }
      pop = Math.max(0, pop - dt / 260);
      g.save(); g.globalAlpha = alpha;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (mode === 'auto') {
        g.font = label.replace('{px}', 15); g.textAlign = 'left';
        g.fillStyle = shade; g.fillText(`Autopilot · ${score}`, 21, 33);
        g.fillStyle = ink; g.globalAlpha = .85 * alpha; g.fillText(`Autopilot · ${score}`, 20, 32);
      } else if (mode === 'you' || mode === 'dead') {
        const px = Math.round(clamp(Math.min(w, h) * .13, 54, 104)), y = top || Math.max(64, h * .11) + px * .2, s = 1 + .28 * Math.sin(Math.min(1, pop) * Math.PI) * pop;
        g.translate(w / 2, y); g.scale(s, s);
        g.font = font.replace('{px}', px);
        if (glow) { g.shadowColor = glowColor; g.shadowBlur = glow; }
        g.fillStyle = shade; g.fillText(score, 0, px * .05);
        g.shadowBlur = 0; g.fillStyle = ink; g.fillText(score, 0, 0);
      }
      g.restore();
    },
  };
}
