// Lumen: a jellyfish in the deep. Each tap is a bell pulse: the bell snaps shut, the jelly surges up trailing its
// tentacles, then sinks. The water darkens with every gap (depth = score) and the jelly is the only light; the gap
// edges carry their own small lights so you can read them in the dark. Everything is drawn in code.
// Units: CSS px, time in 60ths of a second (k), like the shell. Collision is the drawn outline itself.
import { TAU, clamp, lerp, rand, smooth, toward, rng, noise1, hex, mix, rgba, juice, particles, sound, scorer } from './kit.js';

// water by depth (gaps): [depth, top, bottom]
const WATER = [[0, '#0f4a5f', '#041a27'], [10, '#0a3149', '#02101b'], [22, '#061a30', '#010811'], [36, '#030b1a', '#010309'], [60, '#02050d', '#000103']].map(([d, a, b]) => [d, hex(a), hex(b)]);
const LIT = { kelp: hex('#d9c784'), rock: hex('#a6cfe0'), bone: hex('#f3e9cf') };
const BASE = { kelp: hex('#0b160f'), rock: hex('#080e15'), bone: hex('#14120e') };
const MARK = { kelp: [255, 200, 110], rock: [110, 255, 225], bone: [200, 170, 255] };
const NOTES = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880, 987.77]; // D major pentatonic, rising

export default function create(host) {
  const g = host.ctx, reduced = host.reduced;
  const hc = document.createElement('canvas').getContext('2d');   // hit tests, untransformed
  let w = 0, h = 0, u = 1, X = 0;
  const J = juice(reduced), fx = particles(), hud = scorer();

  /* ---------------- sound: everything runs through a low-pass "water" that closes on a crash ---------------- */
  let water = null, chime = null, amb = null, drone = [];
  const DRONE = [55, 82.41, 110.3];
  const S = sound((ctx, out, S) => {
    water = ctx.createBiquadFilter(); water.type = 'lowpass'; water.frequency.value = 2600; water.Q.value = .8; water.connect(out);
    chime = S.echo(.33, .42, 1900, water);
    // the deep: slow-swelling noise, and a low open fifth that drops as you go deeper
    const n = ctx.createBufferSource(); n.buffer = S.noise(); n.loop = true; n.playbackRate.value = .5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    amb = ctx.createGain(); amb.gain.value = 0;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .07; lg.gain.value = .06; lfo.connect(lg); lg.connect(amb.gain);
    n.connect(lp); lp.connect(amb); amb.connect(water); n.start(); lfo.start();
    DRONE.forEach((f, i) => {
      const o = ctx.createOscillator(), gg = ctx.createGain(); o.frequency.value = f; gg.gain.value = [.07, .045, .018][i];
      const l2 = ctx.createOscillator(), l2g = ctx.createGain(); l2.frequency.value = .05 + i * .031; l2g.gain.value = 4; l2.connect(l2g); l2g.connect(o.detune);
      o.connect(gg); gg.connect(water); o.start(); l2.start(); drone.push(o);
    });
    return {
      start() { const t = ctx.currentTime; amb.gain.cancelScheduledValues(t); amb.gain.setTargetAtTime(.15, t, .6); open(); },
      stop() { amb.gain.setTargetAtTime(0, ctx.currentTime, .1); },
    };
  });
  function open() { if (!S.ctx) return; const f = water.frequency, t = S.now(); f.cancelScheduledValues(t); f.setTargetAtTime(2600, t, .25); deepen(0); }
  function deepen(d) { if (!S.ctx) return; const t = S.now(); drone.forEach((o, i) => o.frequency.setTargetAtTime(DRONE[i] * Math.pow(.5, clamp(d / 48, 0, .6)), t, 1.5)); }
  const sfx = {
    pulse() {
      if (!S.on) return; const t = S.now(), v = rand(.94, 1.06);
      S.tone({ f: 150 * v, f1: 58 * v, d: .3, a: .006, g: .42, to: water });
      S.hiss({ type: 'lowpass', f: 900, f1: 180, d: .22, a: .01, g: .3, q: .5, to: water });
      S.tone({ f: 520 * v, f1: 900 * v, d: .09, a: .003, g: .05, at: t + .05, to: water });
    },
    gap(n, near) {
      if (!S.on) return; const f = NOTES[n % NOTES.length] * (near ? 2 : 1), t = S.now();
      [[1, .2, 1.1], [2.76, .06, .4], [5.4, .025, .2]].forEach(([m, gg, d]) => S.tone({ f: f * m, d, a: .004, g: gg, to: chime }));
      S.tone({ f, d: .9, a: .004, g: .11, to: water });
      if (near) { S.hiss({ type: 'highpass', f: 5000, d: .5, a: .01, g: .05, to: chime }); S.tone({ f: f * 1.5, d: .7, at: t + .07, g: .08, to: chime }); }
    },
    hit() {
      if (!S.ctx) return; const t = S.now();
      if (S.on) {
        S.tone({ f: 95, f1: 28, d: .7, a: .004, g: .7, to: S.out });
        S.hiss({ type: 'bandpass', f: 1400, f1: 160, d: .35, a: .002, g: .45, q: .9, to: S.out });
        S.tone({ type: 'triangle', f: 1180, f1: 300, d: .25, g: .07, to: water });
      }
      const f = water.frequency; f.cancelScheduledValues(t); f.setValueAtTime(f.value, t); f.exponentialRampToValueAtTime(150, t + 1.3);
    },
    moan() { if (!S.on) return; const f = rand(150, 190); S.tone({ type: 'triangle', f, f1: f * .62, a: 1.2, d: 2.6, g: .025, to: chime }); },
  };

  /* ---------------- the field: organic columns whose outline is the hit shape ---------------- */
  const HW = () => 27 * u, GAP = () => h * .34, SP = () => Math.max(250, w * .34);
  let gates = [], made = 0, dist = 0, depth = 0, passed = 0, speed = 1, t = 0, moanAt = 20;
  function kindFor(n) {
    const r = Math.random();
    if (n < 6) return 'kelp';
    if (n < 14) return r < .5 ? 'kelp' : 'rock';
    if (n < 26) return r < .15 ? 'kelp' : r < .7 ? 'rock' : 'bone';
    return r < .45 ? 'rock' : 'bone';
  }
  // a column from the gap edge outward: dir 1 grows down (bottom piece), -1 grows up. Points are gate-local x, screen y.
  function column(kind, edge, dir, r) {
    const hw = HW(), len = (dir > 0 ? h - edge : edge) + 80 * u, seed = r() * 100, step = 9 * u;
    let cx, wl, wr, rc;
    if (kind === 'rock') {
      const base = s => hw * (.62 + .95 * Math.pow(Math.min(1, s / (h * .45)), .8));
      const ls = .25 + r() * .5, side = r() < .5 ? -1 : 1, ledge = s => Math.max(0, 1 - Math.abs(s / h - ls) * h / (16 * u)) * hw * .8;
      cx = s => hw * .22 * noise1(s / (60 * u) + seed);
      wl = s => base(s) * (1 + .2 * noise1(s / (26 * u) + seed + 10)) + (side < 0 ? ledge(s) : 0);
      wr = s => base(s) * (1 + .2 * noise1(s / (26 * u) + seed + 20)) + (side > 0 ? ledge(s) : 0);
      rc = hw * .66;
    } else if (kind === 'kelp') {
      const x = (s, k) => Math.sin(s / (24 * u) + k * 2.09 + seed) * hw * .42, th = s => hw * (.32 + .08 * Math.min(1, s / (h * .3)));
      cx = () => 0;
      wl = s => -Math.min(x(s, 0), x(s, 1), x(s, 2)) + th(s);
      wr = s => Math.max(x(s, 0), x(s, 1), x(s, 2)) + th(s);
      rc = hw * .55;
    } else {
      const A = (r() < .5 ? -1 : 1) * hw * (1.1 + r() * .6);
      cx = s => A * Math.pow(s / len, 1.6);
      wl = wr = s => hw * (.42 + .22 * Math.min(1, s / (h * .4)));
      rc = hw * .58;
    }
    const pts = [];
    for (let s = len; s > rc; s -= step) pts.push([cx(s) - wl(s), edge + dir * s]);
    const L0 = wl(rc), R0 = wr(rc), c0 = cx(rc), mid = c0 + (R0 - L0) / 2, rad = (L0 + R0) / 2;
    for (let a = 0; a <= 14; a++) {
      const th = Math.PI - a / 14 * Math.PI, lump = kind === 'rock' ? 1 + (r() - .5) * .14 : 1;
      pts.push([mid + Math.cos(th) * rad * lump, edge + dir * (rc - Math.sin(th) * rc * lump)]);
    }
    for (let s = rc + step; s <= len; s += step) pts.push([cx(s) + wr(s), edge + dir * s]);
    const path = new Path2D(); pts.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y)); path.closePath();
    // surface detail, decorative fronds, and the small lights that mark the gap edge
    const det = new Path2D(), marks = [], blades = [];
    if (kind === 'kelp') {
      for (let k = 0; k < 3; k++) { det.moveTo(Math.sin(len / (24 * u) + k * 2.09 + seed) * hw * .42, edge + dir * len); for (let s = len; s > rc * .8; s -= step) det.lineTo(Math.sin(s / (24 * u) + k * 2.09 + seed) * hw * .42, edge + dir * s); }
      for (let i = 0; i < 9; i++) blades.push({ s: rc * (.1 + r() * .7), ang: .9 + r() * 1.1, l: (40 + r() * 50) * u, ph: r() * TAU, wd: (3.5 + r() * 3) * u, tip: true });
      for (let i = 0; i < 6; i++) blades.push({ s: rc + r() * Math.min(len, h * .45), ang: (r() < .5 ? -1 : 1) * (1.2 + r() * .5), l: (18 + r() * 26) * u, ph: r() * TAU, wd: (4 + r() * 3) * u });
      for (let i = 0; i < 5; i++) marks.push({ x: mid + (r() - .5) * rad * 1.7, y: edge + dir * rc * (.25 + i * .32 + r() * .2), r: (.9 + r() * 1.6) * u, ph: r() * TAU });
    } else if (kind === 'rock') {
      for (let i = 0; i < 6; i++) { const s0 = rc + r() * Math.min(len, h * .5), x0 = cx(s0) + (r() - .5) * hw; det.moveTo(x0, edge + dir * s0); det.lineTo(x0 + (r() - .5) * hw * .9, edge + dir * (s0 + (14 + r() * 26) * u)); det.lineTo(x0 + (r() - .5) * hw * 1.2, edge + dir * (s0 + (30 + r() * 30) * u)); }
      for (let i = 0; i < 4; i++) { const a = Math.PI * (.15 + r() * .7); marks.push({ x: mid + Math.cos(a) * rad * .92, y: edge + dir * (rc - Math.sin(a) * rc * .92), r: (1.6 + r() * 1.6) * u, ph: r() * TAU }); }
    } else {
      det.moveTo(cx(len), edge + dir * len); for (let s = len; s > rc * .6; s -= step * 2) det.lineTo(cx(s) + Math.sin(s * .05) * u, edge + dir * s);
      for (let i = 0; i < 3; i++) { const s0 = rc + r() * Math.min(len, h * .4), x0 = cx(s0); det.moveTo(x0 - wl(s0) * .6, edge + dir * s0); det.lineTo(x0 + (r() - .5) * wl(s0) * .6, edge + dir * (s0 + 10 * u)); }
      for (let i = 0; i < 2; i++) marks.push({ x: mid + (i ? 1 : -1) * rad * .45, y: edge + dir * rc * .3, r: 2 * u, ph: r() * TAU });
    }
    return { pts, path, det, marks, blades, edge, dir, rc, mid };
  }
  function addGate(x) {
    const n = made++, gap = GAP(), gy = h * (.3 + Math.random() * .4), kind = kindFor(n), r = rng(n * 7919 + (Math.random() * 1e6 | 0));
    const tk = kind === 'kelp' ? 'rock' : kind;
    gates.push({ x, gy, gap, kind, tk, n, passed: false, flare: 0, near: 0, minD: 1e9, top: column(tk, gy - gap / 2, -1, r), bot: column(kind, gy + gap / 2, 1, r) });
  }

  /* ---------------- the jelly ---------------- */
  const B = () => 30 * u;
  const hero = { y: 0, vy: 0, age: 99, c: 0, rot: 0, light: 1, dead: false, hx: 0, spin: 0 };
  const TENT = [];
  function makeTentacles() {
    TENT.length = 0;
    const mk = (n, seg, f, wd, kind, i) => ({ n, seg, f, wd, kind, i, p: new Float32Array(n * 2), v: new Float32Array(n * 2) });
    for (let i = 0; i < 8; i++) TENT.push(mk(16, 6.6 * u, ((i + .5) / 8) * 2 - 1, 1.8 * u, 'm', i));
    for (let i = 0; i < 4; i++) TENT.push(mk(10, 5.4 * u, (((i + .5) / 4) * 2 - 1) * .4, 6 * u, 'a', i));
    settle();
  }
  function bellSize() { const b = B(), c = hero.c; return { bw: b * (1 - .2 * c), bh: b * (.8 + .3 * c) }; }
  function local(lx, ly) { const cs = Math.cos(hero.rot), sn = Math.sin(hero.rot); return [X + hero.hx + lx * cs - ly * sn, hero.y + lx * sn + ly * cs]; }
  function root(T) { const { bw } = bellSize(); return local(T.f * bw * (T.kind === 'm' ? .94 : 1), T.kind === 'm' ? 2 * u : -1 * u); }
  function settle() { TENT.forEach(T => { const [x, y] = root(T); for (let j = 0; j < T.n; j++) { T.p[2 * j] = x - j * T.seg * .3; T.p[2 * j + 1] = y + j * T.seg * .95; T.v[2 * j] = T.v[2 * j + 1] = 0; } }); }
  // tentacles: velocity pulled toward the water's flow, then follow-the-leader keeps each segment its length
  // dy: how far the bell moved this step; the tentacles ride along with most of it, so they trail without fountaining
  function tentStep(dt, flow, moved = 0) {
    const drag = 1 - Math.pow(1 - .14, dt), dl = Math.hypot(flow * .55, 1);
    TENT.forEach(T => {
      const [rx, ry] = root(T); T.p[0] = rx; T.p[1] = ry;
      const stiff = 1 - Math.pow(1 - (T.kind === 'a' ? .12 : .07) * (hero.dead ? .3 : 1), dt), rdx = -flow * .55 / dl, rdy = 1 / dl;
      for (let j = 1; j < T.n; j++) {
        const ride = moved * (hero.dead ? .2 : moved > 0 ? .92 : .6) * Math.pow(1 - j / T.n, moved > 0 ? .15 : .4);
        T.p[2 * j + 1] += ride;
        const sway = noise1(t * .7 + j * .23 + T.i * 3.1 + (T.kind === 'a' ? 40 : 0)) * .4 * u;
        let vx = T.v[2 * j], vy = T.v[2 * j + 1];
        vx += (-flow + sway - vx) * drag; vy += ((hero.dead ? .4 : .15) * u - vy) * drag * .5;
        const ox = T.p[2 * j], oy = T.p[2 * j + 1];
        T.p[2 * j] += vx * dt; T.p[2 * j + 1] += vy * dt;
        const px = T.p[2 * j - 2], py = T.p[2 * j - 1], dx = T.p[2 * j] - px, dy = T.p[2 * j + 1] - py, L = Math.hypot(dx, dy) || 1;
        T.p[2 * j] = px + dx / L * T.seg; T.p[2 * j + 1] = py + dy / L * T.seg;
        // a little stiffness toward hanging down and back
        T.p[2 * j] += (px + rdx * T.seg - T.p[2 * j]) * stiff; T.p[2 * j + 1] += (py + rdy * T.seg - T.p[2 * j + 1]) * stiff;
        if (dt > 0) { T.v[2 * j] = (T.p[2 * j] - ox) / dt; T.v[2 * j + 1] = (T.p[2 * j + 1] - oy) / dt; }
      }
    });
  }
  // the bell's hit shape: an ellipse inside the dome, sampled
  function samples() {
    const { bw, bh } = bellSize(), out = [local(0, -bh * .48)];
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; out.push(local(Math.cos(a) * bw * .84, -bh * .48 + Math.sin(a) * bh * .5)); }
    return out;
  }

  /* ---------------- ambience: snow, distant lights, fog layers ---------------- */
  let snow = [], blink = [], LAYERS = [], FORE = null;
  function makeAmbience() {
    const n = Math.round(clamp(w * h / 6500, 60, 240));
    snow = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: .2 + Math.random() * .85, s: Math.random(), ph: Math.random() * TAU }));
    blink = Array.from({ length: 18 }, () => ({ x: Math.random() * w * 2, y: h * (.12 + Math.random() * .7), z: .05 + Math.random() * .12, ph: Math.random() * TAU, sp: .3 + Math.random() * .7, c: Math.random() < .6 ? [120, 230, 255] : [200, 150, 255] }));
    LAYERS = [.07, .15, .27, .45].map((p, i) => ({ p, i, seed: 11 + i * 37, amp: h * (.1 + i * .02), base: h * (.74 + i * .065), top: h * (.05 + i * .03), kelp: Array.from({ length: 4 + i * 2 }, () => Math.random()) }));
    FORE = { p: 1.4, seed: 91, kelp: Array.from({ length: 3 }, () => Math.random()) };
  }
  function waterAt(d) {
    let i = 0; while (i < WATER.length - 2 && d > WATER[i + 1][0]) i++;
    const [d0, a0, b0] = WATER[i], [d1, a1, b1] = WATER[i + 1], f = clamp((d - d0) / (d1 - d0), 0, 1);
    return [mix(a0, a1, f), mix(b0, b1, f)];
  }

  /* ---------------- interface ---------------- */
  let crashed = 0, overHit = null, camY = 0;
  const spd = () => w * .0042;
  const W = {
    overAfter: 1050,
    ui: { ink: '#e6fbff', over: 'rgba(2,12,22,.6)', btn: '#c4f3ff', btnInk: '#04202f', btn2: 'rgba(230,251,255,.14)' },
    get muted() { return S.muted; },
    size(W_, H_) { w = W_; h = H_; u = Math.max(1, h / 900); X = w * .24; makeAmbience(); makeTentacles(); },
    reset(lead) {
      gates = []; made = 0; passed = 0; dist = 0; speed = 1; crashed = 0; overHit = null; depth = 0;
      Object.assign(hero, { y: h / 2, vy: 0, age: 99, c: 0, rot: .08, light: 1, dead: false, hx: 0, spin: 0 });
      const x0 = lead ? w + 60 * u : w * .7; for (let i = 0; i < 4; i++) addGate(x0 + i * SP());
      fx.clear(); J.reset(); settle(); open();
    },
    flap(auto) {
      if (hero.dead) return;
      hero.vy = hero.vy > 0 ? hero.vy * .25 : hero.vy * .7; hero.age = 0;
      if (!auto) sfx.pulse();
      // a ring of light leaves the rim, and a few plankton sparks
      fx.add({ kind: 'ring', x: X + hero.hx, y: hero.y + 4 * u, vx: -spd() * .6, life: .6, size: B() * .7 });
      for (let i = 0; i < 6; i++) fx.add({ kind: 'mote', x: X + hero.hx + rand(-14, 14) * u, y: hero.y + rand(4, 16) * u, vx: rand(-1.6, -.4) * u, vy: rand(.6, 2) * u, drag: .95, life: rand(.6, 1.3), size: rand(1, 2.4) * u });
    },
    auto() {
      if (hero.dead || hero.age < 16) return false;
      const nx = gates.find(t => t.x + HW() * 1.5 > X - 10 * u);
      const target = nx ? nx.gy + nx.gap * .12 : h * .55;
      return hero.y > target && hero.vy > -1.2 * u;
    },
    step(k, m) {
      const ev = { pass: 0, hit: false };
      const kk = J.tick(k); t += kk / 60;
      if (!w) return ev;
      depth = toward(depth, passed, .012, kk);
      camY = toward(camY, (hero.y - h / 2) / h, .04, k);
      if (m === 'ready') {
        const tt = performance.now() / 1000; hero.y = toward(hero.y, h / 2 + Math.sin(tt * 1.6) * 8 * u, .08, k); hero.vy = 0;
        if (hero.age > 100) hero.age = 0;   // a slow idle pulse while it waits
        hero.age += k; hero.c = pulseCurve(hero.age); hero.rot = toward(hero.rot, .06, .05, k);
        const n = Math.max(1, Math.ceil(k / .5)); for (let i = 0; i < n; i++) tentStep(k / n, spd() * .4);
        ambient(k, spd() * .3); fx.step(k); return ev;
      }
      // after a crash the world drifts to a stop
      speed = hero.dead ? toward(speed, 0, .06, kk) : 1;
      const sp = spd() * speed, n = Math.max(1, Math.ceil(kk / .5)), dt = kk / n, G = h * .00045;
      for (let i = 0; i < n; i++) {
        const y0 = hero.y;
        if (!hero.dead) {
          const th = hero.age < 9 ? h * .0035 * Math.pow(1 - hero.age / 9, 1.3) : 0;
          hero.vy += (G - th) * dt; hero.vy *= Math.pow(.958, dt); hero.y += hero.vy * dt;
        } else {
          hero.vy += h * .00024 * dt; hero.vy *= Math.pow(.975, dt); hero.y += hero.vy * dt;
          if (overHit) { hero.hx += overHit.push * dt; overHit.push *= Math.pow(.9, dt); }
        }
        hero.age += dt; tentStep(dt, sp, hero.y - y0);
      }
      hero.c = hero.dead ? toward(hero.c, -.25, .05, kk) : pulseCurve(hero.age);
      hero.rot = hero.dead ? hero.rot + hero.spin * kk : toward(hero.rot, .1 + clamp(-hero.vy / u * .035, -.12, .26), .12, kk);
      if (hero.dead) { hero.spin *= Math.pow(.985, kk); hero.light = Math.max(.12, hero.light - kk * .011) * (Math.random() < .1 && hero.light > .2 ? .55 : 1); }
      dist += sp;
      gates.forEach(gt => { gt.x -= sp; gt.flare = Math.max(0, gt.flare - kk / 50); gt.near = Math.max(0, gt.near - kk / 30); });
      if (gates[0] && gates[0].x < -w * .25 - 100 * u) { const l = gates[gates.length - 1]; gates.shift(); addGate(l.x + SP()); }
      if (!hero.dead) {
        const P = samples(), reach = HW() * 3 + B();
        gates.forEach(gt => {
          if (Math.abs(X - gt.x) < reach) {
            let hit = null, dmin = 1e9;
            for (const piece of [gt.top, gt.bot]) {
              for (const [px, py] of P) if (hc.isPointInPath(piece.path, px - gt.x, py)) { hit = piece; break; }
              if (hit) break;
              for (const [qx, qy] of piece.pts) { const dx = qx + gt.x - P[0][0], dy = qy - P[0][1]; if (Math.abs(dx) < 90 * u && Math.abs(dy) < 90 * u) dmin = Math.min(dmin, Math.hypot(dx, dy)); }
            }
            const { bw } = bellSize(), d = dmin - bw * .84;
            gt.minD = Math.min(gt.minD, d);
            if (d < 30 * u) gt.near = Math.max(gt.near, 1 - d / (30 * u));
            if (hit && m === 'you') { ev.hit = true; overHit = { push: -2.4 * u * (X < gt.x ? 1 : .3), top: hit === gt.top }; }
          }
          if (!gt.passed && gt.x + HW() * 1.2 < X - B()) {
            gt.passed = true; ev.pass++; passed++;
            const near = gt.minD < 10 * u;
            if (m !== 'auto') { sfx.gap(passed - 1, near); if (passed % 6 === 0) deepen(passed); }
            if (near) { gt.flare = 1; spark(X - 6 * u, hero.y < gt.gy ? gt.gy - gt.gap / 2 : gt.gy + gt.gap / 2, 16, [160, 245, 255]); }
            else gt.flare = .4;
          }
        });
        const { bh } = bellSize();
        if (hero.y > h - 4 * u || hero.y - bh < 2 * u) {
          if (m === 'you') { ev.hit = true; overHit = { push: 0, top: hero.y < h / 2 }; }
          else { hero.y = clamp(hero.y, bh + 2 * u, h - 4 * u); hero.vy = 0; }
        }
        if (m !== 'auto' && t > moanAt) { moanAt = t + rand(25, 45); sfx.moan(); }
      }
      ambient(kk, sp); fx.step(kk);
      return ev;
    },
    crash() {
      hero.dead = true; crashed = performance.now();
      const top = overHit && overHit.top; hero.spin = (top ? -1 : 1) * .03; hero.vy = top ? 2 * u : -2.5 * u;
      J.hit(.75, .5, 110, '210,248,255');
      spark(X + hero.hx + 10 * u, hero.y - 10 * u, 28, [190, 250, 255]);
      for (let i = 0; i < 16; i++) fx.add({ kind: 'bubble', x: X + rand(-14, 18) * u, y: hero.y + rand(-14, 6) * u, vx: rand(-.8, .4) * u, vy: rand(-2.4, -.8) * u, drag: .97, g: -.02 * u, life: rand(.8, 1.8), size: rand(1.5, 4.5) * u });
      sfx.hit();
    },
    audio(on) { if (on) S.start(); else S.stop(); },
    mute(on) { S.mute(on); },
    draw(m, score) { draw(m, score); },
    get debug() { return { y: hero.y, vy: hero.vy, X, depth, light: hero.light, audio: S.ctx ? S.ctx.state + (S.on ? ' on' : ' off') : 'none', shake: J.trauma, flash: J.flash, gates: gates.map(gt => ({ x: gt.x, gy: gt.gy, gap: gt.gap, kind: gt.kind })) }; },
  };
  function pulseCurve(a) {
    if (a < 5) return smooth(a / 5);
    const s = a - 5; return Math.exp(-s / 11) * Math.cos(s * .12);   // relaxes, overshoots open a little, settles
  }
  function spark(x, y, n, c) {
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(1, 5.5) * u; fx.add({ kind: 'spark', x, y, vx: Math.cos(a) * v - 1 * u, vy: Math.sin(a) * v, drag: .9, life: rand(.3, .9), size: rand(1, 2.6) * u, c }); }
  }
  function ambient(k, sp) {
    snow.forEach(s => {
      s.x -= sp * s.z * .95 + .05 * k * u; s.y += (.12 + s.z * .1) * k * u + Math.sin(t * .8 + s.ph) * .06 * k;
      if (s.x < -10) { s.x += w + 20; s.y = Math.random() * h; } if (s.y > h + 10) { s.y = -10; s.x = Math.random() * w; }
    });
    blink.forEach(b => { b.x -= sp * b.z; if (b.x < -20) { b.x += w * 2 + 40; b.y = h * (.12 + Math.random() * .7); } });
  }

  /* ---------------- drawing ---------------- */
  let vign = null, vw = 0, vh = 0;
  function vignette() {
    if (vign && vw === w && vh === h) return vign;
    vw = w; vh = h; vign = document.createElement('canvas'); vign.width = Math.ceil(w / 2); vign.height = Math.ceil(h / 2);
    const v = vign.getContext('2d'), r = Math.hypot(w, h) / 4, gr = v.createRadialGradient(w / 4, h / 4, r * .4, w / 4, h / 4, r);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.6)'); v.fillStyle = gr; v.fillRect(0, 0, w, h);
    return vign;
  }
  function kelpStrand(x, base, hh, col, wd, ph, lean) {
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = wd; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, base);
    const P = [];
    for (let q = 0; q <= 1.0001; q += .07) { const px = x + Math.sin(q * 3.2 + t * .55 + ph) * 16 * u * q + lean * q * q, py = base - hh * q; P.push([px, py]); g.lineTo(px, py); }
    g.stroke();
    // long blades along it, alternating sides, streaming back with the current
    for (let i = 2; i < P.length; i += 1) {
      const [px, py] = P[i], s = i % 2 ? 1 : -1, l = wd * (7 + (i * 7 % 5)) * (1 - i / P.length * .35), sw = Math.sin(t * .8 + i * .7 + ph) * .25;
      const ex = px + s * l * .55 - l * .5, ey = py - l * (.5 + sw);
      g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + s * l * .8 - l * .1, py - l * .05, ex, ey); g.quadraticCurveTo(px + s * l * .15, py - l * .45, px, py); g.fill();
    }
  }
  function draw(m, score) {
    if (!w) return;
    const [top, bot] = waterAt(depth), L = hero.light, jx = X + hero.hx, jy = hero.y, deep = clamp(depth / 30, 0, 1);
    const { bh } = bellSize(), lcx = jx, lcy = jy - bh * .45;
    const [sx, sy] = J.shake(14 * u);
    g.save(); g.translate(sx, sy);
    // water
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, rgba(top)); bg.addColorStop(1, rgba(bot));
    g.fillStyle = bg; g.fillRect(-20, -20, w + 40, h + 40);
    // light from the surface, gone by ~14 gaps down
    const shaft = 1 - clamp(depth / 14, 0, 1);
    if (shaft > 0) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const x0 = ((i * .27 + .05) * w * 1.4 - dist * .04) % (w * 1.4) - w * .2, sway = Math.sin(t * .3 + i * 1.7) * 30 * u, wd = (30 + (i * 23) % 50) * u;
        const gr = g.createLinearGradient(0, 0, 0, h * .85); gr.addColorStop(0, `rgba(150,230,240,${.06 * shaft})`); gr.addColorStop(1, 'rgba(150,230,240,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + wd, 0); g.lineTo(x0 + wd * 2.4 + h * .3 + sway, h * .85); g.lineTo(x0 + h * .3 + sway, h * .85); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
    // fog layers: far ones melt into the water, near ones go dark
    LAYERS.forEach(Ly => {
      const i = Ly.i, off = dist * Ly.p, cy = -camY * h * Ly.p * .25, fogc = mix(top, bot, .45 + i * .08), c = mix(fogc, [0, 3, 8], .12 + i * .12);
      g.fillStyle = rgba(c);
      g.beginPath(); g.moveTo(-10, h + 10);
      for (let x = -10; x <= w + 30; x += 16) { const q = (x + off) / (110 + i * 55); g.lineTo(x, cy + Ly.base - Ly.amp * (.5 + .5 * noise1(q + Ly.seed)) - Ly.amp * .3 * noise1(q * 3.3 + Ly.seed * 2)); }
      g.lineTo(w + 30, h + 10); g.fill();
      // caves close in overhead as you go down
      const ov = clamp((depth - 6) / 20, 0, 1);
      if (ov > 0) {
        g.beginPath(); g.moveTo(-10, -10);
        for (let x = -10; x <= w + 30; x += 16) { const q = (x + off) / (120 + i * 60); g.lineTo(x, cy - (1 - ov) * h * .3 + Ly.top + Ly.amp * .7 * (.5 + .5 * noise1(q + Ly.seed + 50)) - 10); }
        g.lineTo(w + 30, -10); g.fill();
      }
      // kelp forests in the shallows
      const kelp = 1 - clamp((depth - 5) / 12, 0, 1);
      if (kelp > 0) Ly.kelp.forEach((s, j) => {
        const span = w + 240, x = ((s * span - off) % span + span) % span - 120;
        if (j < (1 + i) * clamp(w / 900, .5, 1.6)) kelpStrand(x, h + 10, h * (.3 + s * .38) * (.8 + i * .12), rgba(mix(c, fogc, .3), kelp), (2.4 + i * 1.2) * u, s * 20 + j, 18 * u);
      });
      // a whale's ribs, far off, in the deep
      if (i === 1 && depth > 16) {
        const a = clamp((depth - 16) / 8, 0, 1), span = w * 2.2, x0 = ((w * 1.3 - off * 1.2) % span + span) % span - w * .4;
        g.strokeStyle = rgba(mix(c, [26, 36, 46], .35), a); g.lineWidth = 8 * u; g.lineCap = 'round';
        for (let r = 0; r < 8; r++) { const x = x0 + r * 38 * u, hh = h * (.34 - Math.abs(r - 3.5) * .03); g.beginPath(); g.moveTo(x, h * .98 + cy); g.quadraticCurveTo(x + 50 * u, h * .98 - hh + cy, x + 86 * u, h * .98 - hh * .5 + cy); g.stroke(); }
      }
    });
    drawSnow(false, lcx, lcy, L);
    // the gates
    gates.forEach(gt => { if (gt.x > -w * .3 && gt.x < w + 140 * u) { piece(gt, gt.top, gt.tk, lcx, lcy, L); piece(gt, gt.bot, gt.kind, lcx, lcy, L); } });
    // the near foreground: dark rock and kelp sliding past faster than the field
    {
      const off = dist * FORE.p;
      g.fillStyle = 'rgba(1,4,8,.92)'; g.beginPath(); g.moveTo(-10, h + 10);
      for (let x = -10; x <= w + 30; x += 14) { const q = (x + off) / 160; g.lineTo(x, h - h * .03 - h * .07 * Math.max(0, noise1(q + FORE.seed)) ** 1.5 * 2); }
      g.lineTo(w + 30, h + 10); g.fill();
      FORE.kelp.forEach((s, j) => { const span = w * 2.6, x = ((s * span - off) % span + span) % span - w * .3; kelpStrand(x, h + 20, h * (.3 + s * .25), 'rgba(1,4,8,.85)', 5 * u, j * 3, 30 * u); });
    }
    // darkness: the jelly is the only light. It closes in when the light goes out.
    {
      const dark = lerp(.4, .8, deep), r0 = h * .1 * L, r1 = Math.max(w, h) * (.55 + .5 * L);
      const gr = g.createRadialGradient(lcx, lcy, r0, lcx, lcy, r1);
      gr.addColorStop(0, 'rgba(0,2,6,0)'); gr.addColorStop(.35, `rgba(0,2,6,${dark * .55})`); gr.addColorStop(1, `rgba(0,2,6,${dark})`);
      g.fillStyle = gr; g.fillRect(-20, -20, w + 40, h + 40);
    }
    g.globalCompositeOperation = 'lighter';
    // distant living lights, and the small lights on the gap edges, show through the dark
    blink.forEach(b => { const a = Math.max(0, Math.sin(t * b.sp + b.ph)) ** 6 * (.2 + deep * .5); if (a < .01) return; const r = 6 * u; const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r); gr.addColorStop(0, rgba(b.c, a)); gr.addColorStop(1, rgba(b.c, 0)); g.fillStyle = gr; g.fillRect(b.x - r, b.y - r, r * 2, r * 2); });
    gates.forEach(gt => { if (gt.x > -60 * u && gt.x < w + 60 * u) { marks(gt, gt.top, gt.tk, lcx, lcy, L); marks(gt, gt.bot, gt.kind, lcx, lcy, L); } });
    // the pulse rings
    fx.list.forEach(p => {
      if (p.kind !== 'ring') return; const a = 1 - p.age / p.life, r = p.size * (1 + p.age / p.life * 1.8);
      g.strokeStyle = `rgba(150,235,255,${.09 * a * a * L})`; g.lineWidth = 6 * u; g.beginPath(); g.ellipse(p.x, p.y, r, r * .3, 0, 0, TAU); g.stroke();
      g.strokeStyle = `rgba(200,250,255,${.16 * a * a * L})`; g.lineWidth = 1.2 * u; g.stroke();
    });
    g.globalCompositeOperation = 'source-over';
    drawJelly(jx, jy, L);
    g.globalCompositeOperation = 'lighter';
    fx.list.forEach(p => {
      const a = 1 - p.age / p.life;
      if (p.kind === 'spark') { g.fillStyle = rgba(p.c, a); g.beginPath(); g.arc(p.x, p.y, p.size * (.5 + a * .5), 0, TAU); g.fill(); }
      else if (p.kind === 'mote') { g.fillStyle = `rgba(170,240,255,${.7 * a * L})`; g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill(); }
      else if (p.kind === 'bubble') { g.strokeStyle = `rgba(200,240,255,${.5 * a})`; g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.stroke(); }
    });
    g.globalCompositeOperation = 'source-over';
    drawSnow(true, lcx, lcy, L);
    g.restore();
    g.drawImage(vignette(), 0, 0, w, h);
    J.drawFlash(g, w, h);
    const fade = m === 'dead' ? 1 - clamp((performance.now() - crashed - 700) / 300, 0, 1) : 1;
    hud.draw(g, w, h, m, score, { font: '400 {px}px Fraunces, Georgia, serif', ink: 'rgba(226,250,255,.96)', shade: 'rgba(0,10,20,.55)', glow: 20 * u, glowColor: 'rgba(120,230,255,.75)', alpha: fade });
  }
  function drawSnow(front, jx, jy, L) {
    const RL = h * .36 * L;
    g.globalCompositeOperation = 'lighter';
    snow.forEach(s => {
      if ((s.z > .74) !== front) return;
      const d = Math.hypot(s.x - jx, s.y - jy), lit = Math.max(0, 1 - d / RL) ** 1.6;
      const a = (front ? .05 : .06 + s.z * .08) + lit * .8 * s.z, r = (front ? 1.2 + s.s * 2 : .5 + s.s * 1.1) * u * (.6 + s.z * .6);
      if (a < .03) return;
      g.fillStyle = `rgba(${200 + lit * 40 | 0},${235 + lit * 20 | 0},255,${a})`;
      if (r < 1.2) g.fillRect(s.x - r, s.y - r, r * 2, r * 2); else { g.beginPath(); g.arc(s.x, s.y, r, 0, TAU); g.fill(); }
    });
    g.globalCompositeOperation = 'source-over';
  }
  function piece(gt, P, kind, jx, jy, L) {
    const lx = jx - gt.x, boost = 1 + gt.flare * .9 + gt.near * .4, RL = h * .55 * L * boost, lc = LIT[kind];
    g.save(); g.translate(gt.x, 0);
    // fronds behind the stalk
    if (P.blades.length) blades(P, gt, lx, jy, L, true);
    g.fillStyle = rgba(mix(BASE[kind], waterAt(depth)[1], .2)); g.fill(P.path);
    // the jelly's light on it, strongest on the side that faces it
    const gr = g.createRadialGradient(lx, jy, 0, lx, jy, RL);
    gr.addColorStop(0, rgba(lc, .8 * Math.min(1, L * boost))); gr.addColorStop(.3, rgba(lc, .3 * L * boost)); gr.addColorStop(1, rgba(lc, 0));
    g.fillStyle = gr; g.fill(P.path);
    const away = lx < P.mid ? 1 : -1, sh = g.createLinearGradient(P.mid - HW() * 1.6 * away, 0, P.mid + HW() * 1.6 * away, 0);
    sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = sh; g.fill(P.path);
    g.lineWidth = 1.2 * u; g.strokeStyle = 'rgba(0,0,0,.4)'; g.stroke(P.det);
    const gr2 = g.createRadialGradient(lx, jy, 0, lx, jy, RL * .7); gr2.addColorStop(0, rgba(mix(lc, [255, 255, 255], .3), .5 * L)); gr2.addColorStop(1, rgba(lc, 0));
    g.strokeStyle = rgba(mix(lc, waterAt(depth)[0], .5), .16); g.lineWidth = 1.4 * u; g.stroke(P.path);
    g.strokeStyle = gr2; g.lineWidth = 1.8 * u; g.stroke(P.path);
    g.lineWidth = 1 * u; g.stroke(P.det);
    if (P.blades.length) blades(P, gt, lx, jy, L, false);
    g.restore();
  }
  // kelp blades stream from the tip and the sides; soft and see-through, they don't collide
  function blades(P, gt, lx, jy, L, back) {
    const lc = LIT.kelp, RL = h * .45 * L;
    P.blades.forEach((b, i) => {
      if ((i % 2 === 0) !== back) return;
      const y0 = P.edge + P.dir * b.s, x0 = P.mid + (b.tip ? (b.ph - Math.PI) * 2 * u : Math.sign(b.ang) * HW() * .6), sw = Math.sin(t * 1.2 + b.ph) * .3;
      // tip fronds rise from the tip and stream back (left) with the current; side blades stick out and droop back
      const a = b.tip ? (P.dir > 0 ? -Math.PI / 2 - b.ang * .55 - sw : Math.PI / 2 + b.ang * .55 + sw) : -Math.PI / 2 * P.dir + b.ang * .6 + sw - .5;
      const ex = x0 + Math.cos(a) * b.l - (b.tip ? 16 : 10) * u, ey = y0 + Math.sin(a) * b.l;
      const nx = -Math.sin(a) * b.wd, ny = Math.cos(a) * b.wd;
      const d = Math.hypot((x0 + ex) / 2 - lx, (y0 + ey) / 2 - jy), lit = Math.max(0, 1 - d / RL);
      g.fillStyle = rgba(mix([14, 26, 16], lc, lit * .7 * L), back ? .55 : .75);
      g.beginPath(); g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + ex) / 2 + nx, (y0 + ey) / 2 + ny, ex, ey);
      g.quadraticCurveTo((x0 + ex) / 2 - nx * .6, (y0 + ey) / 2 - ny * .6, x0, y0); g.fill();
    });
  }
  function marks(gt, P, kind, jx, jy, L) {
    const lx = jx - gt.x, c = MARK[kind];
    P.marks.forEach(s => {
      const d = Math.hypot(s.x - lx, s.y - jy), near = Math.max(0, 1 - d / (h * .3));
      const a = .45 + .2 * Math.sin(t * 2 + s.ph) + near * .4 * L + gt.flare * .5, r = s.r * (3 + gt.flare * 2 + near);
      const x = s.x + gt.x, gs = g.createRadialGradient(x, s.y, 0, x, s.y, r);
      gs.addColorStop(0, rgba([255, 255, 255], Math.min(1, a))); gs.addColorStop(.18, rgba(c, Math.min(1, a) * .9)); gs.addColorStop(1, rgba(c, 0));
      g.fillStyle = gs; g.fillRect(x - r, s.y - r, r * 2, r * 2);
    });
    if (gt.flare > .01) {
      const a = gt.flare, ey = P.edge + P.dir * P.rc * .3, R = HW() * 3, x = gt.x + P.mid, gf = g.createRadialGradient(x, ey, 0, x, ey, R);
      gf.addColorStop(0, `rgba(170,245,255,${.4 * a})`); gf.addColorStop(1, 'rgba(170,245,255,0)'); g.fillStyle = gf; g.fillRect(x - R, ey - R, R * 2, R * 2);
    }
  }
  function ribbon(T, color, alpha, frill) {
    const n = T.n, Lp = [], Rp = [];
    for (let j = 0; j < n; j++) {
      const x = T.p[2 * j], y = T.p[2 * j + 1], a = j < n - 1 ? j : j - 1, dx = T.p[2 * a + 2] - T.p[2 * a], dy = T.p[2 * a + 3] - T.p[2 * a + 1], l = Math.hypot(dx, dy) || 1;
      let wd = T.wd * Math.pow(1 - j / n, .7) * .5; if (frill) wd *= 1 + .5 * Math.sin(j * 1.9 - t * 4 + T.i);
      Lp.push([x - dy / l * wd, y + dx / l * wd]); Rp.push([x + dy / l * wd, y - dx / l * wd]);
    }
    const gr = g.createLinearGradient(T.p[0], T.p[1], T.p[2 * n - 2], T.p[2 * n - 1]);
    gr.addColorStop(0, rgba(color, alpha)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(Lp[0][0], Lp[0][1]);
    for (let j = 1; j < n; j++) g.lineTo(Lp[j][0], Lp[j][1]);
    for (let j = n - 1; j >= 0; j--) g.lineTo(Rp[j][0], Rp[j][1]);
    g.closePath(); g.fill();
  }
  function drawJelly(jx, jy, L) {
    const { bw, bh } = bellSize(), c = hero.c, lit = .35 + .65 * L;
    g.globalCompositeOperation = 'lighter';
    // the light: a wide soft halo
    const RH = h * .5 * L * (1 + Math.max(0, c) * .1), cy = jy - bh * .45;
    let gr = g.createRadialGradient(jx, cy, 0, jx, cy, RH);
    gr.addColorStop(0, `rgba(100,210,255,${.26 * L})`); gr.addColorStop(.25, `rgba(60,160,235,${.09 * L})`); gr.addColorStop(1, 'rgba(40,100,200,0)');
    g.fillStyle = gr; g.fillRect(jx - RH, cy - RH, RH * 2, RH * 2);
    // tentacles: oral arms first (frilled, rose), then the long fine ones (aqua), with beads of light
    TENT.forEach(T => { if (T.kind === 'a') ribbon(T, [255, 150, 215], .45 * lit, true); });
    TENT.forEach(T => { if (T.kind === 'm') ribbon(T, [130, 225, 255], .6 * lit, false); });
    g.fillStyle = `rgba(200,250,255,${.55 * L})`;
    TENT.forEach(T => { if (T.kind === 'm') for (let j = 3; j < T.n; j += 3) { g.beginPath(); g.arc(T.p[2 * j], T.p[2 * j + 1], 1.1 * u, 0, TAU); g.fill(); } });
    g.globalCompositeOperation = 'source-over';
    // the bell
    g.save(); g.translate(jx, jy); g.rotate(hero.rot);
    const bell = new Path2D(); bell.moveTo(-bw, 0);
    bell.bezierCurveTo(-bw * 1.02, -bh * .78, -bw * .58, -bh, 0, -bh); bell.bezierCurveTo(bw * .58, -bh, bw * 1.02, -bh * .78, bw, 0);
    const lobes = 10; for (let i = lobes; i > 0; i--) { const x0 = bw * ((i / lobes) * 2 - 1), x1 = bw * (((i - 1) / lobes) * 2 - 1); bell.quadraticCurveTo((x0 + x1) / 2, 3.6 * u * (1 - .4 * Math.abs(c)), x1, 0); }
    bell.closePath();
    // a dark body under the glass so it reads against bright water too
    g.fillStyle = `rgba(4,30,48,${.35})`; g.fill(bell);
    g.globalCompositeOperation = 'lighter';
    gr = g.createRadialGradient(0, -bh * .6, bw * .05, 0, -bh * .35, bw * 1.15);
    gr.addColorStop(0, `rgba(215,248,255,${.6 * lit})`); gr.addColorStop(.5, `rgba(120,205,255,${.3 * lit})`); gr.addColorStop(1, `rgba(90,170,255,${.14 * lit})`);
    g.fillStyle = gr; g.fill(bell);
    // radial canals and four rose loops inside
    g.strokeStyle = `rgba(200,245,255,${.22 * L})`; g.lineWidth = .9 * u;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, -bh * .92); g.quadraticCurveTo(bw * i / 4.2, -bh * .5, bw * i / 3.4, 0); g.stroke(); }
    g.fillStyle = `rgba(255,140,210,${.45 * lit})`;
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; g.beginPath(); g.ellipse(Math.cos(a) * bw * .26, -bh * .5 + Math.sin(a) * bh * .14, bw * .16, bh * .1, a, 0, TAU); g.fill(); }
    // rim and a highlight
    g.strokeStyle = `rgba(200,250,255,${.8 * lit})`; g.lineWidth = 1.5 * u; g.stroke(bell);
    g.strokeStyle = `rgba(255,255,255,${.5 * L})`; g.lineWidth = 2.2 * u; g.lineCap = 'round';
    g.beginPath(); g.ellipse(-bw * .1, -bh * .52, bw * .62, bh * .36, 0, Math.PI * 1.12, Math.PI * 1.45); g.stroke();
    // hot core
    gr = g.createRadialGradient(0, -bh * .45, 0, 0, -bh * .45, bw * 1.5);
    gr.addColorStop(0, `rgba(225,255,255,${.5 * L})`); gr.addColorStop(1, 'rgba(120,220,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, -bh * .45, bw * 1.5, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.restore();
  }
  return W;
}
