// Generations (sketch): a jetpack flyer that moves up an era every 10 gaps. The eras use only generic traits:
// resolution, palette size, parallax depth, lighting. 8-bit renders at 1/6 resolution and snaps to 4 colours;
// 16-bit at 1/3 and 16 colours with parallax; 32-bit at 1/2 with smooth gradients; "now" at full resolution with
// light and glow. The music gains voices with each era. The hero is a placeholder figure until Patrick's avatar
// arrives. ?era=0-3 starts in a given era.
import { TAU, clamp, lerp, rand, toward, rng, hex, mix, rgba, juice, particles, sound, scorer } from './kit.js';

const ERAS = [
  { name: '8-bit', scale: 6, pal: ['#1b1030', '#5a2d6e', '#d0708c', '#fbe3c8'] },
  { name: '16-bit', scale: 3, pal: ['#140c1c', '#3b1f4a', '#6b2f5a', '#a43f5a', '#e0605a', '#f7a35c', '#fde08a', '#fffbe0', '#9be37a', '#3fa660', '#1f6a5a', '#1e3d6b', '#3a6ec0', '#6fb4f0', '#b8e4ff', '#7a6a80'] },
  { name: '32-bit', scale: 2, pal: null },
  { name: 'now', scale: 1, pal: null },
].map(e => ({ ...e, rgb: e.pal && e.pal.map(hex) }));
// nearest-colour lookup on a 15-bit cube, per palette
ERAS.forEach(e => {
  if (!e.rgb) return; const L = new Uint8Array(32768);
  for (let i = 0; i < 32768; i++) { const r = (i >> 10) << 3, gg = ((i >> 5) & 31) << 3, b = (i & 31) << 3; let best = 0, bd = 1e9; e.rgb.forEach((c, k) => { const d = (c[0] - r) ** 2 * .3 + (c[1] - gg) ** 2 * .59 + (c[2] - b) ** 2 * .11; if (d < bd) { bd = d; best = k; } }); L[i] = best; }
  e.lut = L;
});
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12].map(s => 261.63 * Math.pow(2, s / 12));
const TUNE = [0, 2, 4, -1, 4, 5, 4, 2, 0, -1, 2, 4, 2, -1, 1, -1, 4, 5, 7, -1, 7, 6, 5, 4, 5, -1, 4, 2, 4, -1, -1, -1]; // scale steps, -1 = rest
const ROOTS = [130.81, 110, 87.31, 98];

export default function create(host) {
  const g = host.ctx, buf = document.createElement('canvas'), b2 = buf.getContext('2d', { willReadFrequently: true });
  let w = 0, h = 0, u = 1, X = 0, dpr = 1;
  const J = juice(host.reduced), fx = particles(), hud = scorer();
  const qe = +new URLSearchParams(location.search).get('era'), START = clamp(isNaN(qe) ? 0 : qe | 0, 0, 3);

  /* music: one tune, more voices per era */
  let ech = null, rev = null;
  const S = sound((ctx, out, S) => { ech = S.echo(.35, .3, 2500); rev = S.verb(2.5, 3); return {}; });
  let n16 = 0, nextT = 0, era = START, eraT = -1e9;
  function play(i, t) {
    const st = i % 32, bar = Math.floor(i / 8) % 4, root = ROOTS[bar], note = TUNE[st];
    const lead = note >= 0 ? SCALE[note] * (era >= 2 ? 1 : 2) : 0;
    if (era === 0) {
      if (lead) S.tone({ type: 'square', f: lead, a: .002, d: .1, g: .06, at: t });
      if (i % 2 === 0) S.tone({ type: 'triangle', f: root * (i % 4 ? 2 : 1), a: .002, d: .12, g: .18, at: t });
      if (i % 4 === 2) S.hiss({ type: 'highpass', f: 6000, a: .001, d: .03, g: .08, at: t });
    } else if (era === 1) {
      if (lead) S.tone({ type: 'square', f: lead, a: .004, d: .14, g: .05, at: t, to: ech }), S.tone({ type: 'square', f: lead, a: .004, d: .14, g: .04, at: t });
      S.tone({ type: 'triangle', f: root * [1, 1.5, 2, 1.5][i % 4], a: .002, d: .1, g: .12, at: t });
      if (i % 4 === 0) S.tone({ f: 140, f1: 50, d: .14, g: .35, at: t }); if (i % 8 === 4) S.hiss({ type: 'bandpass', f: 1800, a: .001, d: .08, g: .18, at: t });
    } else {
      if (lead) S.tone({ type: era === 3 ? 'triangle' : 'sine', f: lead, a: .012, d: .3, g: .1, at: t, to: era === 3 ? rev : ech }), era === 3 && S.tone({ type: 'sine', f: lead * 2, a: .01, d: .2, g: .03, at: t });
      if (i % 8 === 0) [1, 1.25, 1.5].forEach((m, k) => S.tone({ type: 'sawtooth', f: root * m * 2, a: .2, d: 1.4, g: era === 3 ? .03 : .022, detune: (k - 1) * 9, at: t, to: rev }));
      if (i % 2 === 0) S.tone({ type: 'sine', f: root / 2 * (i % 8 === 6 ? 1.5 : 1), a: .005, d: .22, g: .22, at: t });
      if (i % 4 === 0) S.tone({ f: 120, f1: 42, d: .22, g: era === 3 ? .55 : .4, at: t });
      if (era === 3 && i % 2 === 1) S.hiss({ type: 'highpass', f: 8000, a: .001, d: .03, g: .06, at: t });
      if (i % 8 === 4) S.hiss({ type: 'bandpass', f: 1500, a: .002, d: .15, g: .2, at: t, to: rev });
    }
  }
  function schedule() {
    if (!S.on) return; const ctx = S.ctx, q = 60 / 132 / 4;
    if (nextT < ctx.currentTime - .05) nextT = ctx.currentTime + .02;
    while (nextT < ctx.currentTime + .12) { play(n16++, nextT); nextT += q; }
  }
  const sfx = {
    flap() { if (!S.on) return; if (era < 2) S.tone({ type: 'square', f: 300, f1: 620, a: .002, d: .08, g: .07 }); else S.hiss({ type: 'bandpass', f: 700, f1: 1600, a: .01, d: .18, g: .25, q: 1.5 }); },
    gap() { if (!S.on) return; if (era < 2) { S.tone({ type: 'square', f: 988, a: .001, d: .05, g: .05 }); S.tone({ type: 'square', f: 1319, a: .001, d: .09, g: .05, at: S.now() + .05 }); } else S.tone({ f: 1318.5, a: .002, d: .3, g: .1, to: rev }); },
    up() { if (!S.on) return; const t = S.now(); [0, 2, 4, 7].forEach((s, k) => S.tone({ type: era < 2 ? 'square' : 'triangle', f: SCALE[s] * 2, a: .003, d: .16, g: .09, at: t + k * .07 })); },
    hit() { if (!S.on) return; if (era < 2) { S.hiss({ type: 'lowpass', f: 3000, f1: 300, a: .001, d: .3, g: .4, rate: .5 }); S.tone({ type: 'square', f: 440, f1: 55, a: .001, d: .45, g: .08 }); } else { S.tone({ f: 110, f1: 40, d: .45, g: .7 }); S.hiss({ type: 'bandpass', f: 1000, f1: 200, d: .4, g: .4 }); } },
  };

  /* the field: plain rectangles to hit; each era draws them its own way */
  const GAP = () => h * .33, SP = () => Math.max(250, w * .34), HW = () => 34 * u;
  let gates = [], made = 0, passed = 0, speed = 1, dist = 0, t = 0;
  function addGate(x) { const n = made++, gy = h * (.28 + Math.random() * .44); gates.push({ x, gy, gap: GAP(), passed: false, seed: n * 17 + 3 }); }

  /* the hero: a placeholder person with a jetpack */
  const R = () => 22 * u;
  const hero = { y: 0, vy: 0, a: 0, burn: 0, dead: false, spin: 0, legs: { x: 0, v: 0 } };

  let crashed = 0, invert = 0;
  const W = {
    overAfter: 1000,
    ui: { ink: '#fff6ea', over: 'rgba(27,16,48,.62)', btn: '#fbe3c8', btnInk: '#1b1030', btn2: 'rgba(255,246,234,.15)' },
    get muted() { return S.muted; },
    size(a, b, d) { w = a; h = b; dpr = d || 1; u = Math.max(1, h / 900); X = w * .26; },
    reset(lead) {
      gates = []; made = 0; passed = 0; speed = 1; invert = 0; era = START;
      Object.assign(hero, { y: h * .45, vy: 0, a: 0, burn: 0, dead: false, spin: 0 });
      const x0 = lead ? w + 80 * u : w * .7; for (let i = 0; i < 4; i++) addGate(x0 + i * SP());
      fx.clear(); J.reset();
    },
    flap(auto) {
      if (hero.dead) return;
      hero.vy = -h * .0102; hero.burn = 1; hero.legs.v += .12;
      if (!auto) sfx.flap();
    },
    auto() {
      if (hero.dead) return false;
      const nx = gates.find(gt => gt.x + HW() > X - R());
      return hero.y > (nx ? nx.gy + nx.gap * .12 : h * .5) && hero.vy > -.4 * u;
    },
    step(k, m) {
      const ev = { pass: 0, hit: false }, kk = J.tick(k); t += kk / 60;
      schedule();
      if (!w) return ev;
      hero.burn = Math.max(0, hero.burn - kk / 14); invert = Math.max(0, invert - kk / 30);
      hero.legs.v += (-hero.legs.x * .08 + hero.vy / u * -.004) * kk; hero.legs.v *= Math.pow(.88, kk); hero.legs.x += hero.legs.v * kk;
      if (m === 'ready') { hero.y = toward(hero.y, h * .45 + Math.sin(t * 2.2) * 7 * u, .08, k); hero.a = 0; if (Math.sin(t * 2.2) > .97) hero.burn = .6; return ev; }
      speed = hero.dead ? toward(speed, 0, .05, kk) : 1;
      const sp = w * .0042 * speed * kk, n = Math.max(1, Math.ceil(kk / .5)), dt = kk / n;
      for (let i = 0; i < n; i++) { hero.vy += h * .0006 * dt; hero.y += hero.vy * dt; }
      hero.a = hero.dead ? hero.a + .2 * kk : toward(hero.a, clamp(hero.vy / u * .06, -.4, .9), .2, kk);
      if (hero.burn > .3 && !hero.dead) fx.add({ kind: 'puff', x: X - R() * .9, y: hero.y + R() * 1.1, vx: -sp / kk * .5 - .5 * u, vy: rand(1.5, 3) * u, drag: .9, life: rand(.2, .35), size: rand(3, 6) * u });
      dist += sp;
      gates.forEach(gt => { gt.x -= sp; });
      if (gates[0] && gates[0].x < -HW() * 2) { const l = gates[gates.length - 1]; gates.shift(); addGate(l.x + SP()); }
      if (!hero.dead) {
        const r = R() * .85;
        gates.forEach(gt => {
          if (m === 'you' && Math.abs(gt.x - X) < HW() + r && (hero.y - r < gt.gy - gt.gap / 2 || hero.y + r > gt.gy + gt.gap / 2)) ev.hit = true;
          if (!gt.passed && gt.x + HW() < X - r) {
            gt.passed = true; ev.pass++; passed++; if (m !== 'auto') sfx.gap();
            const e = Math.min(3, START + Math.floor(passed / 10)); if (e !== era) { era = e; eraT = performance.now(); J.hit(0, .6, 0, '255,255,255'); if (m !== 'auto') sfx.up(); }
          }
        });
        if (hero.y > h - r || hero.y < r) { if (m === 'you') ev.hit = true; else { hero.y = clamp(hero.y, r, h - r); hero.vy = 0; } }
      }
      fx.step(kk);
      return ev;
    },
    crash() {
      hero.dead = true; crashed = performance.now(); hero.vy = -h * .008;
      J.hit(.6, era < 2 ? 0 : .45, 100); if (era < 2 && !host.reduced) invert = 1;
      for (let i = 0; i < 12; i++) { const a = rand(0, TAU), v = rand(1, 5) * u; fx.add({ kind: 'bit', x: X, y: hero.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .15 * u, drag: .97, life: rand(.4, .9), size: rand(3, 5) * u }); }
      sfx.hit();
    },
    audio(on) { if (on) { S.start(); nextT = 0; } else S.stop(); },
    mute(on) { S.mute(on); },
    draw(m, score) { draw(m, score); },
    get debug() { return { y: hero.y, vy: hero.vy, X, era, gates: gates.map(gt => ({ x: gt.x, gy: gt.gy, gap: gt.gap })) }; },
  };

  function draw(m, score) {
    if (!w) return;
    const E = ERAS[era], [sx, sy] = J.shake(12 * u);
    if (E.scale > 1) {
      // draw the world small, snap it to the era's palette, then blow it up with hard pixels
      const s = E.scale, bw = Math.ceil(w / s), bh = Math.ceil(h / s);
      if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
      b2.setTransform(1 / s, 0, 0, 1 / s, Math.round(sx / s), Math.round(sy / s)); world(b2, E);
      if (E.lut) {
        const im = b2.getImageData(0, 0, bw, bh), d = im.data, L = E.lut, P = E.rgb, inv = invert > .5, dz = era === 1 ? 26 : 0;
        for (let i = 0; i < d.length; i += 4) {
          const px = (i >> 2) % bw, py = ((i >> 2) / bw) | 0, o = dz ? (BAYER[(py & 3) * 4 + (px & 3)] / 16 - .47) * dz : 0;
          let k = L[((clamp(d[i] + o, 0, 255) >> 3) << 10) | ((clamp(d[i + 1] + o, 0, 255) >> 3) << 5) | (clamp(d[i + 2] + o, 0, 255) >> 3)]; if (inv) k = P.length - 1 - k; const c = P[k]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
        b2.putImageData(im, 0, 0);
      }
      g.save(); g.imageSmoothingEnabled = false; g.drawImage(buf, 0, 0, bw * s, bh * s); g.restore();
    } else { g.save(); g.translate(sx, sy); world(g, E); g.restore(); }
    J.drawFlash(g, w, h);
    // the era banner
    const since = performance.now() - eraT;
    if (since < 1600) {
      const a = since < 200 ? since / 200 : 1 - clamp((since - 1100) / 500, 0, 1);
      g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = era < 2 ? `700 ${Math.round(28 * u)}px ui-monospace, Menlo, monospace` : `600 ${Math.round(30 * u)}px "General Sans", system-ui, sans-serif`;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(ERAS[era].name, w / 2 + 2, h * .32 + 2); g.fillStyle = '#fff6ea'; g.fillText(ERAS[era].name, w / 2, h * .32); g.restore();
    }
    const fade = m === 'dead' ? 1 - clamp((performance.now() - crashed - 700) / 300, 0, 1) : 1;
    hud.draw(g, w, h, m, score, era < 2 ? { font: '700 {px}px ui-monospace, Menlo, monospace', ink: '#fff6ea', shade: 'rgba(27,16,48,.6)', alpha: fade } : { font: '600 {px}px "General Sans", system-ui, sans-serif', ink: '#ffffff', shade: 'rgba(0,0,0,.25)', glow: era === 3 ? 18 : 0, glowColor: 'rgba(255,200,150,.8)', alpha: fade });
  }

  // the world, drawn in CSS px into c; the palette pass (if any) cleans up the colours afterwards
  function world(c, E) {
    const e = era;
    // sky
    if (e === 0) { c.fillStyle = '#5a2d6e'; c.fillRect(-20, -20, w + 40, h + 40); }
    else {
      const sg = c.createLinearGradient(0, 0, 0, h);
      if (e === 1) { sg.addColorStop(0, '#1e3d6b'); sg.addColorStop(.6, '#3a6ec0'); sg.addColorStop(1, '#f7a35c'); }
      else if (e === 2) { sg.addColorStop(0, '#2a2a6a'); sg.addColorStop(.55, '#7a5aa8'); sg.addColorStop(1, '#f0a090'); }
      else { sg.addColorStop(0, '#1c3a6e'); sg.addColorStop(.5, '#5f8fd0'); sg.addColorStop(1, '#ffd2a8'); }
      c.fillStyle = sg; c.fillRect(-20, -20, w + 40, h + 40);
    }
    // sun or moon
    const sunX = w * .74, sunY = h * .3;
    if (e === 3) { const gl = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * .5); gl.addColorStop(0, 'rgba(255,236,200,.9)'); gl.addColorStop(.1, 'rgba(255,220,170,.5)'); gl.addColorStop(1, 'rgba(255,200,150,0)'); c.fillStyle = gl; c.fillRect(0, 0, w, h); }
    c.fillStyle = e === 0 ? '#fbe3c8' : '#fff4d8'; c.beginPath(); c.arc(sunX, sunY, (e === 0 ? 30 : 38) * u, 0, TAU); c.fill();
    // layers of hills: one in 8-bit, three in 16-bit and up
    const layers = e === 0 ? 1 : 3;
    for (let i = 0; i < layers; i++) {
      const p = [.12, .25, .45][i] * (e === 0 ? 2 : 1), base = h * (.66 + i * .1), amp = h * (.12 - i * .02);
      const col = e === 0 ? '#1b1030' : e === 1 ? ['#6b2f5a', '#3b1f4a', '#1f6a5a'][i] : e === 2 ? ['#9a6aa0', '#6a4a88', '#3a3a6a'][i] : ['#8aa8d8', '#5f7fb0', '#3d5a80'][i];
      if (e >= 2) { const hg = c.createLinearGradient(0, base - amp, 0, h); hg.addColorStop(0, col); hg.addColorStop(1, rgba(mix(hex(col), [20, 10, 40], .5))); c.fillStyle = hg; } else c.fillStyle = col;
      c.beginPath(); c.moveTo(-20, h + 20); const off = dist * p, st = e === 0 ? 24 : 12;
      for (let x = -20; x <= w + st; x += st) { const q = (x + off) / (160 + i * 60); c.lineTo(x, base - amp * (.5 + .3 * Math.sin(q) + .2 * Math.sin(q * 2.3 + i))); }
      c.lineTo(w + 20, h + 20); c.fill();
      if (e === 3 && i < 2) { c.fillStyle = `rgba(255,220,190,${.12 - i * .04})`; c.fillRect(0, base - amp * 1.4, w, amp * 2); }   // haze between layers
    }
    // gates
    gates.forEach(gt => { if (gt.x > -HW() * 2 && gt.x < w + HW() * 2) gate(c, gt, e); });
    // jet puffs and bits
    fx.list.forEach(p => { const a = 1 - p.age / p.life; c.fillStyle = p.kind === 'puff' ? (e < 2 ? '#fbe3c8' : `rgba(255,220,180,${a})`) : (e < 2 ? '#d0708c' : `rgba(255,180,150,${a})`); const s = p.size * (p.kind === 'puff' ? .5 + a * .5 : 1); if (e < 2 || p.kind === 'bit') c.fillRect(p.x - s / 2, p.y - s / 2, s, s); else { c.beginPath(); c.arc(p.x, p.y, s, 0, TAU); c.fill(); } });
    person(c, e);
    if (e === 3) { const v = c.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, h * .9); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,10,40,.35)'); c.fillStyle = v; c.fillRect(0, 0, w, h); }
  }
  function gate(c, gt, e) {
    const x0 = gt.x - HW(), wd = HW() * 2, top = gt.gy - gt.gap / 2, bot = gt.gy + gt.gap / 2;
    for (const [y0, y1] of [[-10, top], [bot, h + 10]]) {
      if (e === 0) {
        // stacked blocks with a bevel
        const bs = wd / 2;
        for (let y = y1 === top ? top - bs : bot; y1 === top ? y > -bs : y < h; y += y1 === top ? -bs : bs) for (let i = 0; i < 2; i++) { c.fillStyle = '#d0708c'; c.fillRect(x0 + i * bs, y, bs, bs); c.fillStyle = '#fbe3c8'; c.fillRect(x0 + i * bs, y, bs, 6); c.fillStyle = '#1b1030'; c.fillRect(x0 + i * bs, y + bs - 6, bs, 6); c.fillRect(x0 + i * bs + bs - 6, y, 6, bs); }
      } else if (e === 1) {
        // a cairn of uneven stones, narrowest at the gap
        const r = rng(gt.seed + (y1 === top ? 0 : 99)), up = y1 === top;
        let y = up ? top : bot, i = 0;
        while (up ? y > -10 : y < h + 10) {
          const sh = (22 + r() * 14) * u, sw = wd * (i ? .78 + r() * .22 : .62), ox = (wd - sw) * r(), ry = up ? y - sh : y;
          c.fillStyle = '#3b1f4a'; c.fillRect(x0 + ox, ry, sw, sh);
          c.fillStyle = i % 2 ? '#a43f5a' : '#7a6a80'; c.fillRect(x0 + ox + 2 * u, ry + 2 * u, sw - 4 * u, sh - 4 * u);
          c.fillStyle = i % 2 ? '#e0605a' : '#b8a8c0'; c.fillRect(x0 + ox + 2 * u, ry + 2 * u, sw - 4 * u, 4 * u);
          c.fillStyle = '#6b2f5a'; c.fillRect(x0 + ox + sw - 8 * u, ry + 6 * u, 6 * u, sh - 8 * u);
          y += up ? -sh : sh; i++;
        }
      } else {
        // 32-bit: a shaded crystal slab; now: the same, lit, with a rim and a glow at the gap edge
        const lg = c.createLinearGradient(x0, 0, x0 + wd, 0);
        if (e === 2) { lg.addColorStop(0, '#c8b0f0'); lg.addColorStop(.35, '#8a6ad0'); lg.addColorStop(1, '#3a2a70'); } else { lg.addColorStop(0, '#fff1e0'); lg.addColorStop(.3, '#d9b8a8'); lg.addColorStop(1, '#5a4060'); }
        c.fillStyle = lg; c.beginPath();
        const tip = y1 === top ? top : bot, dir = y1 === top ? -1 : 1, far = y1 === top ? -10 : h + 10;
        c.moveTo(x0, far); c.lineTo(x0, tip + dir * 18 * u); c.lineTo(x0 + wd * .5, tip); c.lineTo(x0 + wd, tip + dir * 18 * u); c.lineTo(x0 + wd, far); c.fill();
        c.fillStyle = e === 2 ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(x0, tip + dir * 18 * u); c.lineTo(x0 + wd * .5, tip); c.lineTo(x0 + wd * .5, far); c.lineTo(x0, far); c.fill();
        if (e === 3) { const gl = c.createRadialGradient(gt.x, tip, 0, gt.x, tip, 60 * u); gl.addColorStop(0, 'rgba(255,220,180,.5)'); gl.addColorStop(1, 'rgba(255,220,180,0)'); c.fillStyle = gl; c.fillRect(gt.x - 60 * u, tip - 60 * u, 120 * u, 120 * u); }
      }
    }
  }
  function person(c, e) {
    const r = R(); c.save(); c.translate(X, hero.y); c.rotate(hero.a);
    // jetpack and flame
    if (hero.burn > .05 && !hero.dead) { c.fillStyle = e < 2 ? '#fbe3c8' : '#ffcc66'; c.beginPath(); c.moveTo(-r * 1.1, r * .5); c.lineTo(-r * .55, r * .5); c.lineTo(-r * .82, r * (1 + hero.burn * 1.4)); c.fill(); }
    c.fillStyle = e === 0 ? '#1b1030' : '#7a6a80'; c.fillRect(-r * 1.15, -r * .5, r * .6, r * 1.1);
    // legs swing on a spring
    c.strokeStyle = e === 0 ? '#1b1030' : '#3b1f4a'; c.lineWidth = r * .32; c.lineCap = e < 2 ? 'butt' : 'round';
    c.beginPath(); c.moveTo(-r * .1, r * .55); c.lineTo(-r * .1 - hero.legs.x * r * .6, r * 1.35); c.moveTo(r * .2, r * .55); c.lineTo(r * .2 - hero.legs.x * r * .4, r * 1.4); c.stroke();
    // body and head
    c.fillStyle = e === 0 ? '#d0708c' : e === 1 ? '#3a6ec0' : '#4f7fd0'; c.fillRect(-r * .55, -r * .45, r * 1.05, r * 1.1);
    c.fillStyle = e === 0 ? '#fbe3c8' : '#f2c6a0'; c.beginPath(); c.arc(0, -r * .9, r * .55, 0, TAU); c.fill();
    c.fillStyle = e === 0 ? '#1b1030' : '#4a2a20'; c.beginPath(); c.arc(0, -r * 1.05, r * .55, Math.PI * 1.05, Math.PI * 2.05); c.fill();
    if (e === 3) { c.fillStyle = 'rgba(255,240,220,.35)'; c.beginPath(); c.arc(r * .15, -r * 1.05, r * .2, 0, TAU); c.fill(); }
    c.restore();
  }
  return W;
}
