// Burner (sketch): a hot-air balloon at golden hour. A tap is a burner blast: the flame and roar are instant, the
// lift comes late, because the air has to heat. Sandstone hoodoos below, overhangs above, then cloud banks, then a
// storm. The sky follows the visitor's own clock (?hour=0-23 to try others); at night the flame is the only light.
import { TAU, clamp, lerp, rand, smooth, toward, rng, noise1, hex, mix, rgba, juice, particles, sound, scorer } from './kit.js';

const SKY = [[0, '#080d22', '#1a2042'], [4.8, '#141a3c', '#2e2c58'], [6.2, '#3a3f78', '#f2a07b'], [8, '#4f8fd0', '#f6d9b0'], [12, '#3a7fd0', '#b8dcf2'], [16.3, '#4a73b8', '#f7cf8e'], [18.6, '#3b3570', '#ff8a5c'], [19.9, '#1b1f4a', '#6b4a7a'], [21.2, '#0b1030', '#1e2650'], [24, '#080d22', '#1a2042']].map(([t, a, b]) => [t, hex(a), hex(b)]);
const GORES = ['#f1e4c8', '#c4502e', '#2f6f73', '#e2a43b'].map(hex);

export default function create(host) {
  const g = host.ctx, reduced = host.reduced, hc = document.createElement('canvas').getContext('2d');
  let w = 0, h = 0, u = 1, X = 0;
  const J = juice(reduced), fx = particles(), hud = scorer();
  const qh = new URLSearchParams(location.search).get('hour');
  const hourNow = () => { if (qh !== null && !isNaN(+qh)) return +qh % 24; const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

  /* sound: wind, the burner's roar, a warm wooden chime, a thump */
  let wind = null, windF = null;
  const S = sound((ctx, out, S) => {
    const n = ctx.createBufferSource(); n.buffer = S.noise(); n.loop = true;
    windF = ctx.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 500; windF.Q.value = .7;
    wind = ctx.createGain(); wind.gain.value = 0;
    const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = .09; lg.gain.value = 220; l.connect(lg); lg.connect(windF.frequency);
    n.connect(windF); windF.connect(wind); wind.connect(out); n.start(); l.start();
    return { start() { wind.gain.setTargetAtTime(.09, ctx.currentTime, .8); }, stop() { wind.gain.setTargetAtTime(0, ctx.currentTime, .1); } };
  });
  const sfx = {
    burn() { if (!S.on) return; S.hiss({ type: 'lowpass', f: 1400, f1: 500, a: .03, d: .5, g: .45, q: 2 }); S.tone({ type: 'sawtooth', f: 62, f1: 48, a: .03, d: .45, g: .1 }); S.hiss({ type: 'highpass', f: 3000, a: .002, d: .06, g: .15 }); },
    gap(n) { if (!S.on) return; const f = [392, 440, 523.25, 587.33, 659.25, 783.99][n % 6]; S.tone({ type: 'triangle', f, d: .5, g: .14 }); S.tone({ f: f * 4, d: .12, g: .05 }); S.tone({ type: 'triangle', f: f * 1.5, d: .6, g: .07, at: S.now() + .09 }); },
    hit() { if (!S.on) return; S.tone({ f: 110, f1: 40, d: .5, g: .7 }); S.hiss({ type: 'bandpass', f: 900, f1: 300, d: .4, g: .4, q: .8 }); S.hiss({ type: 'highpass', f: 2500, f1: 1200, a: .01, d: .6, g: .12 }); },
  };

  /* the field: hoodoos below; overhangs, then cloud banks, then storm cells above. The drawn outline is the hit shape. */
  const GAP = () => h * .38, SP = () => Math.max(280, w * .36), HW = () => 34 * u;
  let gates = [], made = 0, passed = 0, dist = 0, speed = 1, t = 0;
  function hoodoo(edge, r) {
    const hw = HW(), p = new Path2D(), pts = [], segs = [];
    let y = edge, k = 0;
    // a cap rock, then stacked, waisted segments down to the ground
    const cap = { w: hw * (1.15 + r() * .3), h: (14 + r() * 8) * u };
    segs.push({ y0: y, y1: y + cap.h, w: cap.w, cap: true }); y += cap.h;
    while (y < h + 40) { const sh = (34 + r() * 40) * u, ww = hw * (.75 + r() * .45) * (1 + k * .08); segs.push({ y0: y, y1: y + sh, w: ww }); y += sh; k++; }
    const L = [], R = [];
    segs.forEach(s => { const pinch = s.cap ? 1 : .78; L.push([-s.w * pinch, s.y0], [-s.w, (s.y0 + s.y1) / 2]); R.push([s.w * pinch, s.y0], [s.w, (s.y0 + s.y1) / 2]); });
    p.moveTo(L[0][0], L[0][1] + 6 * u); p.quadraticCurveTo(0, edge - 4 * u, R[0][0], R[0][1] + 6 * u);
    for (let i = 1; i < R.length; i++) p.quadraticCurveTo(R[i - 1][0] * 1.08, (R[i - 1][1] + R[i][1]) / 2, R[i][0], R[i][1]);
    p.lineTo(R[R.length - 1][0], h + 60); p.lineTo(L[L.length - 1][0], h + 60);
    for (let i = L.length - 1; i > 0; i--) p.quadraticCurveTo(L[i - 1][0] * 1.08, (L[i - 1][1] + L[i][1]) / 2, L[i - 1][0], L[i - 1][1]);
    p.closePath();
    return { p, segs };
  }
  function overhang(edge, r, kind) {
    const hw = HW(), p = new Path2D();
    if (kind === 'rock') {
      const L = [], Rr = [], bands = [], lean = (r() - .5) * hw * .8, steps = Math.max(3, Math.round((edge + 20) / (44 * u)));
      for (let i = 0; i < steps; i++) {
        const f = i / steps, y = -20 + (edge - 26 * u + 20) * f, wide = hw * (1.05 + (1 - f) * (1 + r() * .5)), lx = lean * f;
        const jag = () => (r() - .5) * hw * .28;
        L.push([lx - wide + jag(), y], [lx - wide * (.86 + r() * .1) + jag(), y + 20 * u]); Rr.push([lx + wide + jag(), y], [lx + wide * (.86 + r() * .1) + jag(), y + 20 * u]);
        if (i) bands.push(y);
      }
      const tx = lean, tw = hw * (.95 + r() * .2);
      p.moveTo(L[0][0], L[0][1]); L.forEach(q => p.lineTo(q[0], q[1]));
      p.lineTo(tx - tw, edge - 16 * u); p.lineTo(tx - tw * .55, edge - 3 * u); p.lineTo(tx + tw * .05, edge); p.lineTo(tx + tw * .6, edge - 5 * u); p.lineTo(tx + tw, edge - 18 * u);
      for (let i = Rr.length - 1; i >= 0; i--) p.lineTo(Rr[i][0], Rr[i][1]);
      p.closePath();
      return { p, bands };
    }
    // cloud bank: a hanging tower of puffs, widest at the top, lowest puff at the gap edge
    const puffs = [];
    for (let y = edge, row = 0; y > -hw * 2; row++) {
      const spread = hw * (.7 + row * .25), n = 2 + Math.min(2, row), rr = hw * (.85 + Math.min(row, 4) * .1);
      for (let i = 0; i < n; i++) { const a = n === 1 ? .5 : i / (n - 1), x = (a - .5) * spread * 2 + (r() - .5) * hw * .3, py = y - rr + Math.abs(a - .5) * rr * .5 + (row ? 0 : 2 * u); puffs.push([x, py, rr * (.85 + r() * .3) * (row ? 1 : 1 - Math.abs(a - .5) * .4)]); }
      y -= rr * 1.25;
    }
    puffs.forEach(([x, y, rr]) => { p.moveTo(x + rr, y); p.arc(x, y, rr, 0, TAU); });
    return { p, puffs };
  }
  function addGate(x) {
    const n = made++, r = rng(n * 131 + (Math.random() * 1e6 | 0)), gap = GAP(), gy = h * (.32 + Math.random() * .36);
    const kind = n < 10 ? 'rock' : n < 22 ? 'cloud' : 'storm';
    gates.push({ x, gy, gap, kind, passed: false, bot: hoodoo(gy + gap / 2, r), top: overhang(gy - gap / 2, r, kind), flash: 0 });
  }

  /* the balloon */
  const R = () => 34 * u;
  const hero = { y: 0, vy: 0, heat: 0, burn: 0, sway: { x: 0, v: 0 }, swing: { x: 0, v: 0 }, dead: false, deflate: 0, spin: 0, hx: 0 };
  function samples() {
    const r = R(), out = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; out.push([X + hero.hx + Math.cos(a) * r * .9, hero.y + Math.sin(a) * r * .95]); }
    const by = hero.y + r * 1.55, bx = X + hero.hx + Math.sin(hero.swing.x) * r * .5;
    out.push([bx - 7 * u, by], [bx + 7 * u, by], [bx - 7 * u, by + 11 * u], [bx + 7 * u, by + 11 * u]);
    return out;
  }
  // the autopilot looks ahead, because the lift lags: would a burn now keep it nearer the gap than waiting?
  function cost(tap, target) {
    let y = hero.y, vy = hero.vy, heat = hero.heat, c = 0;
    if (tap) { heat = Math.min(1.6, heat + .6); vy -= h * .0018; }
    for (let f = 0; f < 48; f++) { heat *= .97; vy += h * .00042 - heat * h * .0008; vy *= .972; y += vy; if (f > 6) c += Math.abs(y - target); }
    return c;
  }

  /* scenery */
  let stars = [], dust = [], MESAS = [];
  function makeScenery() {
    stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * .6, s: Math.random() }));
    dust = Array.from({ length: Math.round(clamp(w / 8, 30, 140)) }, () => ({ x: Math.random() * w, y: h * (.78 + Math.random() * .22), z: .5 + Math.random(), l: Math.random() }));
    MESAS = [.08, .18, .32].map((p, i) => ({ p, i, seed: 7 + i * 19, base: h * (.7 + i * .08), amp: h * (.16 - i * .03) }));
  }
  function skyAt(hr) {
    let i = 0; while (i < SKY.length - 2 && hr > SKY[i + 1][0]) i++;
    const [t0, a0, b0] = SKY[i], [t1, a1, b1] = SKY[i + 1], f = clamp((hr - t0) / (t1 - t0), 0, 1);
    return [mix(a0, a1, f), mix(b0, b1, f)];
  }

  let crashed = 0, hitTop = false;
  const spd = () => w * .0038;
  const W = {
    overAfter: 1150,
    ui: { ink: '#fff8ee', over: 'rgba(40,20,30,.55)', btn: '#ffe2b8', btnInk: '#3a1d10', btn2: 'rgba(255,248,238,.16)' },
    get muted() { return S.muted; },
    size(a, b) { w = a; h = b; u = Math.max(1, h / 900); X = w * .26; makeScenery(); },
    reset(lead) {
      gates = []; made = 0; passed = 0; dist = 0; speed = 1; crashed = 0;
      Object.assign(hero, { y: h * .48, vy: 0, heat: .52, burn: 0, dead: false, deflate: 0, spin: 0, hx: 0 }); hero.sway.x = hero.sway.v = hero.swing.x = hero.swing.v = 0;
      const x0 = lead ? w + 80 * u : w * .7; for (let i = 0; i < 4; i++) addGate(x0 + i * SP());
      fx.clear(); J.reset();
    },
    flap(auto) {
      if (hero.dead) return;
      hero.heat = Math.min(1.6, hero.heat + .6); hero.vy -= h * .0018; hero.burn = 1; hero.sway.v -= .02; hero.swing.v += .03;
      if (!auto) sfx.burn();
    },
    auto() {
      if (hero.dead || hero.burn > .55) return false;
      const nx = gates.find(gt => gt.x + HW() * 1.4 > X - R());
      const target = (nx ? nx.gy : h * .5) - R() * .3;
      return cost(true, target) < cost(false, target);
    },
    step(k, m) {
      const ev = { pass: 0, hit: false }, kk = J.tick(k); t += kk / 60;
      if (!w) return ev;
      hero.burn = Math.max(0, hero.burn - kk / 28);
      if (m === 'ready') {
        const tt = performance.now() / 1000; hero.y = toward(hero.y, h * .48 + Math.sin(tt * 1.1) * 6 * u, .05, k); hero.vy = 0;
        if (Math.sin(tt * .9) > .995 && hero.burn < .1) hero.burn = .7;
        swayStep(k); ambient(k, spd() * .3); fx.step(k); return ev;
      }
      speed = hero.dead ? toward(speed, 0, .05, kk) : 1;
      const v = spd() * speed, sp = v * kk, n = Math.max(1, Math.ceil(kk / .5)), dt = kk / n;
      for (let i = 0; i < n; i++) {
        if (!hero.dead) { hero.heat *= Math.pow(.97, dt); hero.vy += (h * .00042 - hero.heat * h * .0008) * dt; hero.vy *= Math.pow(.972, dt); }
        else { hero.vy += h * .0005 * dt; hero.vy *= Math.pow(.99, dt); hero.hx += (hitTop ? .4 : -.6) * u * dt * speed; }
        hero.y += hero.vy * dt;
        const floor = h * .95 - R() * 1.55 - 11 * u;
        if (hero.dead && hero.y > floor) { hero.y = floor; if (hero.vy > 2 * u) { for (let j = 0; j < 10; j++) fx.add({ kind: 'grit', x: X + hero.hx + rand(-14, 14) * u, y: h * .95, vx: rand(-2, 2) * u, vy: rand(-3, -1) * u, g: .15 * u, drag: .96, life: rand(.4, .8), size: rand(1.5, 3) * u }); hero.swing.v += .08; } hero.vy = hero.vy > 2 * u ? -hero.vy * .25 : 0; }
      }
      if (hero.dead) { hero.deflate = Math.min(1, hero.deflate + kk / 35); hero.spin += (hitTop ? .004 : -.006) * kk; }
      swayStep(kk);
      // flame particles while burning
      if (hero.burn > .3 && !hero.dead) for (let i = 0; i < 2; i++) fx.add({ kind: 'flame', x: X + hero.hx + rand(-3, 3) * u, y: hero.y + R() * 1.25, vx: rand(-.3, .3) * u - v * .3, vy: rand(-2.6, -1.4) * u, drag: .93, life: rand(.18, .32), size: rand(3, 6) * u });
      dist += sp;
      gates.forEach(gt => { gt.x -= sp; gt.flash = Math.max(0, gt.flash - kk / 20); if (gt.kind === 'storm' && !reduced && Math.random() < .002 * kk) gt.flash = 1; });
      if (gates[0] && gates[0].x < -HW() * 4) { const l = gates[gates.length - 1]; gates.shift(); addGate(l.x + SP()); }
      if (!hero.dead) {
        const P = samples();
        gates.forEach(gt => {
          if (Math.abs(gt.x - X) < HW() * 3 && m === 'you') {
            for (const [px, py] of P) {
              if (hc.isPointInPath(gt.bot.p, px - gt.x, py)) { ev.hit = true; hitTop = false; break; }
              if (hc.isPointInPath(gt.top.p, px - gt.x, py)) { ev.hit = true; hitTop = true; break; }
            }
          }
          if (!gt.passed && gt.x + HW() * 1.5 < X - R()) { gt.passed = true; ev.pass++; passed++; if (m !== 'auto') sfx.gap(passed - 1); }
        });
        if (hero.y + R() * 1.55 + 11 * u > h * .95 || hero.y - R() < 4 * u) {
          if (m === 'you') { ev.hit = true; hitTop = hero.y < h / 2; }
          else { hero.y = clamp(hero.y, R() + 4 * u, h * .95 - R() * 1.55 - 12 * u); hero.vy = 0; }
        }
      }
      ambient(kk, v); fx.step(kk);
      return ev;
    },
    crash() {
      hero.dead = true; crashed = performance.now(); hero.vy = hitTop ? 2 * u : -1.5 * u;
      J.hit(.7, .45, 120, '255,236,210');
      for (let i = 0; i < 18; i++) { const a = rand(0, TAU), v = rand(1, 5) * u; fx.add({ kind: 'grit', x: X + R() * (hitTop ? 0 : .6), y: hero.y + (hitTop ? -R() : R()), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g: .15 * u, drag: .97, life: rand(.5, 1.1), size: rand(1.5, 3.5) * u }); }
      sfx.hit();
    },
    audio(on) { if (on) S.start(); else S.stop(); },
    mute(on) { S.mute(on); },
    draw(m, score) { draw(m, score); },
    get debug() { return { y: hero.y, vy: hero.vy, heat: hero.heat, X, hour: hourNow(), gates: gates.map(gt => ({ x: gt.x, gy: gt.gy, gap: gt.gap, kind: gt.kind })) }; },
  };
  function swayStep(k) {
    // the envelope leans against the climb and settles; the basket swings under it
    const n = Math.max(1, Math.ceil(k / .5)), dt = k / n;
    for (let i = 0; i < n; i++) {
      hero.sway.v += (clamp(hero.vy / u * -.012, -.12, .12) - hero.sway.x) * .02 * dt; hero.sway.v *= Math.pow(.94, dt); hero.sway.x += hero.sway.v * dt;
      hero.swing.v += (-hero.swing.x * .03 - hero.sway.v * .4) * dt; hero.swing.v *= Math.pow(.97, dt); hero.swing.x += hero.swing.v * dt;
    }
  }
  function ambient(k, sp) {
    dust.forEach(d => { d.x -= (sp + 1.6 * u) * d.z * k; d.y += Math.sin(t * 2 + d.l * 9) * .2 * k; if (d.x < -20) { d.x = w + 20; d.y = h * (.78 + Math.random() * .22); } });
  }

  function draw(m, score) {
    if (!w) return;
    const hr = hourNow(), [top, bot] = skyAt(hr), day = clamp(Math.sin((hr - 5.6) / 13.6 * Math.PI) * 1.4, 0, 1), night = 1 - day, storm = clamp((passed - 22) / 6, 0, 1) * .6;
    const sunCol = mix([255, 240, 220], [255, 150, 80], 1 - clamp(Math.sin((hr - 5.6) / 13.6 * Math.PI) * 2, 0, 1));
    const [sx, sy] = J.shake(14 * u);
    g.save(); g.translate(sx, sy);
    const sg = g.createLinearGradient(0, 0, 0, h); sg.addColorStop(0, rgba(mix(top, [40, 44, 56], storm))); sg.addColorStop(1, rgba(mix(bot, [70, 70, 80], storm)));
    g.fillStyle = sg; g.fillRect(-20, -20, w + 40, h + 40);
    // stars and the moon at night, the sun by day
    if (night > .05) { g.fillStyle = '#fff'; stars.forEach(s => { g.globalAlpha = night * (.3 + .7 * s.s) * (.7 + .3 * Math.sin(t * 2 + s.s * 20)); g.fillRect(((s.x * w - dist * .01) % w + w) % w, s.y * h, 1.4 * u, 1.4 * u); }); g.globalAlpha = 1; }
    const arc = (hr - 6) / 13, sunX = w * (.1 + .8 * clamp(arc, 0, 1)), sunY = h * (.75 - Math.sin(clamp(arc, 0, 1) * Math.PI) * .6);
    if (day > .02) { const R0 = 90 * u, gs = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, R0 * 3); gs.addColorStop(0, rgba(sunCol, .9 * day)); gs.addColorStop(.08, rgba(sunCol, .6 * day)); gs.addColorStop(1, rgba(sunCol, 0)); g.fillStyle = gs; g.fillRect(sunX - R0 * 3, sunY - R0 * 3, R0 * 6, R0 * 6); g.fillStyle = rgba(mix(sunCol, [255, 255, 255], .5), day); g.beginPath(); g.arc(sunX, sunY, 20 * u, 0, TAU); g.fill(); }
    else { g.fillStyle = 'rgba(240,240,255,.85)'; g.beginPath(); g.arc(w * .78, h * .2, 16 * u, 0, TAU); g.fill(); }
    // mesas fading into haze
    const haze = mix(bot, top, .2), rockDay = mix([196, 104, 63], sunCol, .15), rockN = [18, 16, 26];
    MESAS.forEach(M => {
      const off = dist * M.p, base = mix(rockN, rockDay, day), c = mix(base, haze, .75 - M.i * .22);
      g.fillStyle = rgba(mix(c, [60, 60, 70], storm)); g.beginPath(); g.moveTo(-10, h + 10);
      for (let x = -10; x <= w + 30; x += 8) { const q = (x + off) / (200 + M.i * 60), n = noise1(q + M.seed); g.lineTo(x, M.base - M.amp * (.2 + .72 * smooth((n - .02) * 4.5 + .5) + .06 * noise1(q * 6 + 3))); }
      g.lineTo(w + 30, h + 10); g.fill();
    });
    // ground
    g.fillStyle = rgba(mix(mix([60, 30, 22], [210, 140, 90], day), [50, 50, 60], storm)); g.fillRect(-20, h * .93, w + 40, h * .1);
    // gates
    const fx0 = X + hero.hx, fy0 = hero.y + R() * 1.2, flame = hero.dead ? 0 : .35 + hero.burn * .65;
    gates.forEach(gt => { if (gt.x > -HW() * 4 && gt.x < w + HW() * 4) drawGate(gt, day, sunCol, night, fx0, fy0, flame, storm); });
    // dust in the wind
    g.fillStyle = rgba(mix([120, 90, 70], [240, 210, 170], day), .35);
    dust.forEach(d => { g.fillRect(d.x, d.y, (3 + d.l * 8) * u * d.z, 1.1 * u); });
    // rain in the storm
    if (storm > .05) { g.strokeStyle = `rgba(200,210,230,${.3 * storm})`; g.lineWidth = 1 * u; g.beginPath(); for (let i = 0; i < 80; i++) { const x = ((i * 97.3 + t * 900) % (w + 100)) - 50, y = ((i * 53.1 + t * 1400) % (h + 60)) - 30; g.moveTo(x, y); g.lineTo(x - 6 * u, y + 16 * u); } g.stroke(); }
    drawBalloon(day, night, sunCol);
    // flame and grit
    g.globalCompositeOperation = 'lighter';
    fx.list.forEach(p => { const a = 1 - p.age / p.life; if (p.kind === 'flame') { g.fillStyle = `rgba(255,${150 + a * 90 | 0},60,${a * .8})`; g.beginPath(); g.arc(p.x, p.y, p.size * (.4 + a * .6), 0, TAU); g.fill(); } });
    g.globalCompositeOperation = 'source-over';
    fx.list.forEach(p => { if (p.kind === 'grit') { g.fillStyle = `rgba(120,60,40,${1 - p.age / p.life})`; g.fillRect(p.x, p.y, p.size, p.size); } });
    g.restore();
    J.drawFlash(g, w, h);
    const fade = m === 'dead' ? 1 - clamp((performance.now() - crashed - 800) / 300, 0, 1) : 1;
    hud.draw(g, w, h, m, score, { font: '700 {px}px Fraunces, Georgia, serif', ink: '#fff8ee', shade: 'rgba(80,30,20,.45)', alpha: fade });
  }
  function drawGate(gt, day, sunCol, night, fx0, fy0, flame, storm) {
    g.save(); g.translate(gt.x, 0);
    const lx = fx0 - gt.x;
    // hoodoo: banded sandstone, lit from the sun's side by day, by the flame at night
    const sand = mix([40, 26, 30], mix([206, 110, 66], sunCol, .2), day);
    g.fillStyle = rgba(mix(sand, [70, 70, 80], storm)); g.fill(gt.bot.p);
    const sh = g.createLinearGradient(-HW() * 1.4, 0, HW() * 1.4, 0); sh.addColorStop(0, `rgba(255,230,190,${.25 * day})`); sh.addColorStop(.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, `rgba(40,10,20,${.35})`);
    g.fillStyle = sh; g.fill(gt.bot.p);
    g.save(); g.clip(gt.bot.p); g.fillStyle = `rgba(90,30,20,${.18 + .1 * day})`; gt.bot.segs.forEach((s, i) => { if (i % 2) g.fillRect(-HW() * 2, s.y0, HW() * 4, (s.y1 - s.y0) * .35); }); g.restore();
    // top piece
    if (gt.kind === 'rock') {
      g.fillStyle = rgba(mix(sand, [0, 0, 0], .12)); g.fill(gt.top.p); g.fillStyle = sh; g.fill(gt.top.p);
      g.save(); g.clip(gt.top.p); g.fillStyle = `rgba(90,30,20,${.2 + .1 * day})`; gt.top.bands.forEach((y, i) => g.fillRect(-HW() * 4, y, HW() * 8, (i % 2 ? 7 : 12) * u)); g.fillStyle = `rgba(255,236,200,${.18 * day})`; gt.top.bands.forEach(y => g.fillRect(-HW() * 4, y - 1.5 * u, HW() * 8, 1.5 * u)); g.restore();
    }
    else {
      const cl = gt.kind === 'storm' ? mix([70, 74, 90], [235, 235, 255], gt.flash) : mix(mix([60, 62, 90], [255, 246, 236], day), sunCol, .15 * day);
      g.fillStyle = rgba(cl); g.fill(gt.top.p);
      // shade the underside and the far side, as one soft body
      const cy = gt.gy - gt.gap / 2, cs = g.createLinearGradient(-HW() * 2, cy - HW() * 3, HW() * 1.5, cy);
      cs.addColorStop(0, 'rgba(0,0,30,0)'); cs.addColorStop(1, `rgba(40,30,70,${gt.kind === 'storm' ? .45 : .28})`);
      g.fillStyle = cs; g.fill(gt.top.p);
    }
    // at night the flame lights what's near
    if (night > .05 && flame > 0) {
      const R0 = h * .35 * flame, gr = g.createRadialGradient(lx, fy0, 0, lx, fy0, R0); gr.addColorStop(0, `rgba(255,170,90,${.55 * night * flame})`); gr.addColorStop(1, 'rgba(255,170,90,0)');
      g.fillStyle = gr; g.fill(gt.bot.p); g.fill(gt.top.p);
    }
    g.restore();
  }
  function drawBalloon(day, night, sunCol) {
    const r = R(), x = X + hero.hx, y = hero.y, df = hero.deflate;
    // at night the burner is the only warm light in the sky
    if (night > .05 && !hero.dead) { const gl = night * (.18 + hero.burn * .3), gh = g.createRadialGradient(x, y + r, 0, x, y + r, r * 4); gh.addColorStop(0, `rgba(255,160,80,${gl})`); gh.addColorStop(1, 'rgba(255,160,80,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gh; g.fillRect(x - r * 4, y - r * 3, r * 8, r * 8); g.globalCompositeOperation = 'source-over'; }
    g.save(); g.translate(x, y); g.rotate(hero.sway.x + hero.spin);
    // basket on ropes, swinging
    const sw = hero.swing.x, bx = Math.sin(sw) * r * .5, by = r * 1.55;
    g.strokeStyle = 'rgba(60,40,30,.9)'; g.lineWidth = 1 * u;
    g.beginPath(); g.moveTo(-r * .45, r * .85); g.lineTo(bx - 6 * u, by); g.moveTo(r * .45, r * .85); g.lineTo(bx + 6 * u, by); g.stroke();
    g.fillStyle = '#6b4226'; g.beginPath(); g.roundRect(bx - 7 * u, by, 14 * u, 11 * u, 2 * u); g.fill();
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(bx - 7 * u, by + 2 * u, 14 * u, 2 * u);
    // the burner flame
    if (hero.burn > .02 && !hero.dead) {
      g.globalCompositeOperation = 'lighter';
      const fl = hero.burn, gf = g.createRadialGradient(bx, by - 4 * u, 0, bx, by - 4 * u, 16 * u * (.6 + fl));
      gf.addColorStop(0, `rgba(255,240,180,${fl})`); gf.addColorStop(.4, `rgba(255,140,40,${.7 * fl})`); gf.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = gf; g.beginPath(); g.ellipse(bx, by - 8 * u, 6 * u * (.6 + fl), 14 * u * (.5 + fl), 0, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    // the envelope: a teardrop of coloured gores; it collapses on a crash
    const sy = 1 - df * .55, sxk = 1 + df * .15 + hero.burn * .04;
    g.save(); g.scale(sxk, sy * (1 + hero.burn * .03));
    const env = new Path2D();
    env.moveTo(0, -r * 1.05); env.bezierCurveTo(r * 1.25, -r * 1.05, r * 1.15, r * .35, r * .42, r * .85);
    env.lineTo(-r * .42, r * .85); env.bezierCurveTo(-r * 1.15, r * .35, -r * 1.25, -r * 1.05, 0, -r * 1.05);
    g.save(); g.clip(env);
    // gores as meridians of a round envelope, so the stripes curve and meet at the crown and the mouth
    const edge = []; for (let j = 0; j <= 14; j++) { const q = j / 14, m = 1 - q; edge.push([3 * m * m * q * r * 1.25 + 3 * m * q * q * r * 1.15 + q * q * q * r * .42, m * m * m * -r * 1.05 + 3 * m * m * q * -r * 1.05 + 3 * m * q * q * r * .35 + q * q * q * r * .85]); }
    for (let i = 0; i < 8; i++) {
      const a0 = -Math.PI / 2 + i * Math.PI / 8 + Math.sin(t * 3 + i) * df * .1, a1 = a0 + Math.PI / 8;
      g.fillStyle = rgba(mix(GORES[i % 4], [20, 16, 30], night * .75)); g.beginPath();
      edge.forEach(([ex, ey], j) => j ? g.lineTo(Math.sin(a0) * ex, ey) : g.moveTo(Math.sin(a0) * ex, ey));
      for (let j = edge.length - 1; j >= 0; j--) g.lineTo(Math.sin(a1) * edge[j][0], edge[j][1]);
      g.fill();
    }
    const shade = g.createLinearGradient(-r, 0, r, 0); shade.addColorStop(0, `rgba(255,240,220,${.3 * day})`); shade.addColorStop(.5, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(20,0,20,.35)');
    g.fillStyle = shade; g.fillRect(-r * 1.3, -r * 1.2, r * 2.6, r * 2.2);
    // lit from inside by the flame (strongest at night)
    const glow = (hero.dead ? 0 : .25 + hero.burn * .75) * (.35 + .65 * night);
    if (glow > .02) { g.globalCompositeOperation = 'lighter'; const gi = g.createRadialGradient(0, r * .7, 0, 0, r * .2, r * 1.3); gi.addColorStop(0, `rgba(255,170,80,${.7 * glow})`); gi.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gi; g.fillRect(-r * 1.3, -r * 1.2, r * 2.6, r * 2.2); g.globalCompositeOperation = 'source-over'; }
    g.restore();
    g.strokeStyle = 'rgba(40,20,20,.35)'; g.lineWidth = 1 * u; g.stroke(env);
    g.restore(); g.restore();
  }
  return W;
}
