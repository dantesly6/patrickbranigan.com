// Pulse (sketch): a spark of light in a rhythm world. The track is synthesized here and scheduled on the audio
// clock; the gates are placed on that same clock, so each one crosses the spark exactly on a beat, and a tap's arc
// lasts one beat (tapping on the beat holds height). Each gap brings in another part of the track. Sherbet neons on
// a dark field that throbs with the kick; a crash splits the colours and the music falls under a closing filter.
import { TAU, clamp, lerp, rand, hex, mix, rgba, juice, particles, sound, scorer } from './kit.js';

const BPM = 112, B = 60 / BPM;
const NEON = ['#c6f1dd', '#e4d6ff', '#ffe27a', '#ffc8e6', '#c4e4ff'].map(hex);   // the site's Sherbet pastels
const SAT = ['#3dffb0', '#a77bff', '#ffcc2e', '#ff5fbf', '#4fb8ff'].map(hex);    // the same hues at full strength, for the bars
const CHORDS = [[110, 130.81, 164.81], [87.31, 110, 130.81], [130.81, 164.81, 196], [98, 123.47, 146.83]]; // Am F C G
const LEAD = [[0, 4, 9], [6, 3, 7], [10, 2, 7], [14, 1, 12]]; // [16th step, chord tone, semitone lift]

export default function create(host) {
  const g = host.ctx;
  let w = 0, h = 0, u = 1, X = 0, V = 0;
  const J = juice(host.reduced), fx = particles(), hud = scorer();

  /* the track */
  let mus = null, mlp = null, an = null, wave = null, bassF = null, ech = null, rev = null;
  const S = sound((ctx, out, S) => {
    mus = ctx.createGain(); mus.gain.value = .9;
    mlp = ctx.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 16000; mlp.Q.value = .8;
    an = ctx.createAnalyser(); an.fftSize = 1024; wave = new Float32Array(an.fftSize);
    mus.connect(mlp); mlp.connect(out); mlp.connect(an);
    bassF = ctx.createBiquadFilter(); bassF.type = 'lowpass'; bassF.frequency.value = 420; bassF.Q.value = 6; bassF.connect(mus);
    ech = S.echo(B * .75, .38, 3000, mus); rev = S.verb(2.4, 3, mus);
    return { start() { anchored = false; } };
  });
  let mclock = 0, wclock = 0, anchor = 0, anchored = false, next16 = 0, level = -1;
  function play16(i, t) {
    const sub = i % 4, beat = (i >> 2) % 4, step = i % 16, bar = i >> 4, ch = CHORDS[bar % 4];
    if (sub === 0) { S.tone({ f: 165, f1: 44, a: .002, d: .3, g: level < 0 ? .5 : .85, at: t, to: mus }); pump(t); }
    if (level >= 1 && sub === 2) S.hiss({ type: 'highpass', f: 7500, a: .001, d: .045, g: .14, at: t, to: mus });
    if (level >= 6 && (sub === 1 || sub === 3)) S.hiss({ type: 'highpass', f: 9000, a: .001, d: .025, g: .06, at: t, to: mus });
    if (level >= 2 && sub % 2 === 0) { const oct = [1, 1, 2, 1, 1, 2, 1, 1.5][(step >> 1) % 8]; S.tone({ type: 'sawtooth', f: ch[0] / 2 * oct, a: .004, d: B * .42, g: .32, at: t, to: bassF }); }
    if (level >= 5 && sub === 0 && beat % 2 === 1) { S.hiss({ type: 'bandpass', f: 1600, q: .9, a: .002, d: .14, g: .4, at: t, to: mus }); S.hiss({ type: 'bandpass', f: 1600, q: .9, a: .002, d: .14, g: .25, at: t, to: rev }); }
    if (level >= 3) { const n = ch[[0, 1, 2, 1][step % 4]] * (step % 8 < 4 ? 4 : 8); S.tone({ type: 'triangle', f: n, a: .003, d: .11, g: .055, at: t, to: ech }); }
    if (level >= 9) LEAD.forEach(([s, tone, lift]) => { if (s === step) S.tone({ type: 'sine', f: ch[tone % 3] * 4 * Math.pow(2, (lift % 12) / 12), a: .02, d: B * 1.1, g: .1, at: t, to: ech }); });
    if (step === 0) ch.forEach((f, k) => [-7, 7].forEach(dt => S.tone({ type: 'sawtooth', f: f * 2, a: .35, d: B * 3.6, g: .028, detune: dt + k, at: t, to: mlp })));
  }
  let pumpT = 0;
  function pump(t) { pumpT = t; }
  function schedule() {
    if (!S.on || !anchored) return;
    const ctx = S.ctx, q = B / 4;
    if (anchor + next16 * q < ctx.currentTime - .02) next16 = Math.ceil((ctx.currentTime - anchor) / q);
    while (anchor + next16 * q < ctx.currentTime + .12) { play16(next16, anchor + next16 * q); next16++; }
  }
  // keep the music clock locked to what's heard; re-anchor after a stall (suspend, hidden tab)
  function sync(k) {
    mclock += k / 60;
    if (!S.on) { anchored = false; return; }
    const ctx = S.ctx, heard = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
    if (!anchored) { anchor = heard - mclock; anchored = true; next16 = Math.ceil(mclock / (B / 4)); return; }
    const drift = heard - anchor - mclock;
    if (Math.abs(drift) > .25) { anchor = heard - mclock; next16 = Math.ceil(mclock / (B / 4)); } else mclock += drift * .1;
  }
  const sfx = {
    tap(n) { if (!S.on) return; const ch = CHORDS[Math.floor(mclock / (B * 4)) % 4]; S.tone({ type: 'triangle', f: ch[n % 3] * 4, a: .002, d: .1, g: .1 }); S.tone({ f: ch[n % 3] * 8, a: .001, d: .05, g: .04 }); },
    gap() { if (!S.on) return; S.tone({ f: 1760, f1: 2640, a: .002, d: .16, g: .07, to: ech }); },
    hit() {
      if (!S.on) return; const t = S.now();
      S.hiss({ type: 'lowpass', f: 6000, f1: 200, a: .001, d: .5, g: .6 }); S.tone({ type: 'sawtooth', f: 420, f1: 38, a: .002, d: .8, g: .25 }); S.tone({ type: 'square', f: 433, f1: 41, a: .002, d: .8, g: .12 });
      mlp.frequency.cancelScheduledValues(t); mlp.frequency.setValueAtTime(mlp.frequency.value, t); mlp.frequency.exponentialRampToValueAtTime(260, t + .35);
    },
    open() { if (!S.ctx) return; const t = S.now(); mlp.frequency.cancelScheduledValues(t); mlp.frequency.setValueAtTime(Math.max(200, mlp.frequency.value), t); mlp.frequency.exponentialRampToValueAtTime(16000, t + .6); },
  };

  /* the field: gate j crosses the spark at T0 + 2j beats */
  const GAPF = () => h * (passed < 12 ? .34 : passed < 24 ? .31 : .28), HW = () => 26 * u;
  let gates = [], T0 = 0, made = 0, passed = 0, lastGy = 0, speed = 1, leadX = 0;
  // the first gate's beat: the first beat that puts it at or past leadX
  const align = () => { T0 = Math.ceil(((leadX - X) / V + wclock) / B) * B; };
  function addGate() {
    const j = made++, gap = GAPF(), lo = h * .12 + gap / 2, hi = h * .88 - gap / 2;
    const gy = clamp(lastGy + rand(-.22, .22) * h, lo, hi); lastGy = gy;
    gates.push({ j, gy, gap, passed: false, col: NEON[Math.floor(j / 8) % NEON.length], sat: SAT[Math.floor(j / 8) % SAT.length], flash: 0, seed: Math.random() * 100 });
  }
  const gx = gt => X + (T0 + gt.j * 2 * B - wclock) * V;

  /* the spark */
  const hero = { y: 0, vy: 0, sq: 0, dead: false, trail: [], taps: 0, dim: 1 };
  const RAD = () => 8 * u, G = () => h * .0006, FLAP = () => G() * B * 30;

  let split = 0, crashed = 0;
  const W = {
    overAfter: 1000,
    ui: { ink: '#ffeaf6', over: 'rgba(18,6,26,.62)', btn: '#ffc8e6', btnInk: '#4b0b34', btn2: 'rgba(255,234,246,.14)' },
    get muted() { return S.muted; },
    size(a, b) { w = a; h = b; u = Math.max(1, h / 900); X = w * .28; V = Math.max(240, w * .34) / (2 * B); },
    reset(lead) {
      gates = []; made = 0; passed = 0; speed = 1; split = 0; level = -1; lastGy = h * .5;
      wclock = mclock;
      leadX = lead ? w + 60 * u : w * .72; align();
      Object.assign(hero, { y: h * .5, vy: 0, sq: 0, dead: false, trail: [], dim: 1 });
      while (made < 6) addGate();
      fx.clear(); J.reset(); sfx.open();
    },
    flap(auto) {
      if (hero.dead) return;
      hero.vy = -FLAP(); hero.sq = 1; hero.taps++;
      fx.add({ kind: 'ring', x: X, y: hero.y, life: .35, size: RAD() });
      if (!auto) sfx.tap(hero.taps);
    },
    auto() {
      if (hero.dead) return false;
      const nx = gates.find(gt => gx(gt) + HW() > X - RAD());
      return hero.y > (nx ? nx.gy + nx.gap * .1 : h * .55) && hero.vy > -.5 * u;
    },
    step(k, m) {
      const ev = { pass: 0, hit: false }, kk = J.tick(k);
      sync(k);
      if (m === 'you' && level < 0) level = 0;
      if (m !== 'dead') wclock = mclock; else { speed = lerp(speed, 0, 1 - Math.pow(.9, kk)); wclock += kk / 60 * speed; }
      schedule();
      if (!w) return ev;
      hero.sq = Math.max(0, hero.sq - kk / 9);
      if (m === 'ready') {
        const ph = (wclock % B) / B; hero.y = h * .5 - Math.sin(ph * Math.PI) * h * .03; hero.vy = 0; align();   // gates wait off the right edge
      } else {
        const n = Math.max(1, Math.ceil(kk / .5)), dt = kk / n;
        for (let i = 0; i < n; i++) { hero.vy = Math.min(hero.vy + G() * dt * (hero.dead ? .7 : 1), h * .016); hero.y += hero.vy * dt; }
      }
      if (hero.dead) hero.dim = Math.max(0, hero.dim - kk / 50);
      // the trail streams back at the world's speed
      const dx = V / 60 * kk * (m === 'dead' ? speed : 1);
      hero.trail.forEach(p => { p.x -= dx; });
      if (!hero.dead) hero.trail.unshift({ x: X, y: hero.y }); else if (hero.trail.length) hero.trail.pop();
      if (hero.trail.length > 40) hero.trail.length = 40;
      gates.forEach(gt => { gt.flash = Math.max(0, gt.flash - kk / 16); });
      if (gates.length && gx(gates[0]) < -HW() * 3) gates.shift();
      while (gates.length < 6) addGate();
      if (!hero.dead) {
        const r = RAD();
        gates.forEach(gt => {
          const x = gx(gt);
          if (m === 'you' && Math.abs(x - X) < HW() + r * .8 && (hero.y - r * .8 < gt.gy - gt.gap / 2 || hero.y + r * .8 > gt.gy + gt.gap / 2)) ev.hit = true;
          if (!gt.passed && x + HW() < X - r) { gt.passed = true; gt.flash = 1; ev.pass++; passed++; if (m === 'you') { level = passed; sfx.gap(); } }
        });
        if (hero.y > h - r || hero.y < r) { if (m === 'you') ev.hit = true; else { hero.y = clamp(hero.y, r, h - r); hero.vy = 0; } }
      }
      fx.step(kk);
      split = Math.max(0, split - kk / 40);
      return ev;
    },
    crash() {
      hero.dead = true; crashed = performance.now(); hero.vy = -FLAP() * .4; level = -2;
      J.hit(.75, .5, 90, '255,200,230'); if (!host.reduced) split = 1;
      for (let i = 0; i < 26; i++) { const a = rand(0, TAU), v = rand(1.5, 7) * u; fx.add({ kind: 'shard', x: X, y: hero.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .12 * u, drag: .95, life: rand(.4, 1), size: rand(1.5, 3.5) * u, col: NEON[i % 5] }); }
      sfx.hit();
    },
    audio(on) { if (on) S.start(); else S.stop(); },
    mute(on) { S.mute(on); },
    draw(m, score) { draw(m, score); },
    get debug() { return { y: hero.y, vy: hero.vy, X, beat: wclock / B, anchored, level, gates: gates.map(gt => ({ x: gx(gt), gy: gt.gy, gap: gt.gap })) }; },
  };

  function draw(m, score) {
    if (!w) return;
    const ph = ((wclock % B) + B) % B / B, kick = m === 'dead' ? 0 : Math.exp(-ph * 6), sec = NEON[Math.floor(Math.max(0, passed) / 8) % NEON.length];
    const [sx, sy] = J.shake(16 * u);
    g.save(); g.translate(sx, sy);
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0d0614'); bg.addColorStop(1, '#1b0a24');
    g.fillStyle = bg; g.fillRect(-20, -20, w + 40, h + 40);
    // a dot field scrolling at half speed, brightening on the kick
    const sp = 34 * u, off = (wclock * V * .4) % sp;
    g.fillStyle = rgba(sec, .07 + .1 * kick);
    for (let x = -off; x < w + sp; x += sp) for (let y = sp / 2; y < h; y += sp) g.fillRect(x, y, 2 * u, 2 * u);
    // the track's own waveform, wide and faint across the middle
    g.strokeStyle = rgba(sec, .12 + .18 * kick); g.lineWidth = 2 * u; g.beginPath();
    if (an && S.on) { an.getFloatTimeDomainData(wave); for (let i = 0; i < 256; i++) { const x = i / 255 * w, y = h * .5 + wave[i * 2] * h * .22; i ? g.lineTo(x, y) : g.moveTo(x, y); } }
    else for (let i = 0; i <= 96; i++) { const x = i / 96 * w, y = h * .5 + Math.sin(i * .5 + wclock * 9) * Math.sin(i * .07 + wclock) * h * .03 * (.4 + kick); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    // a bloom at the spark that swells on the kick
    const bl = g.createRadialGradient(X, hero.y, 0, X, hero.y, h * (.3 + .06 * kick)); bl.addColorStop(0, rgba(sec, (.12 + .1 * kick) * hero.dim)); bl.addColorStop(1, rgba(sec, 0));
    g.fillStyle = bl; g.fillRect(0, 0, w, h);
    if (split > .01) {
      // chromatic split: the lit layer drawn twice, red and cyan, pulled apart
      g.globalCompositeOperation = 'lighter';
      layer([255, 60, 110], -split * 14 * u, kick); layer([60, 230, 255], split * 14 * u, kick);
      g.globalCompositeOperation = 'source-over';
    } else layer(null, 0, kick);
    // shards and tap rings
    g.globalCompositeOperation = 'lighter';
    fx.list.forEach(p => {
      const a = 1 - p.age / p.life;
      if (p.kind === 'ring') { g.strokeStyle = rgba(sec, a * .8); g.lineWidth = 2 * u * a; g.beginPath(); g.arc(p.x - (p.age * V), p.y, p.size + (1 - a) * 40 * u, 0, TAU); g.stroke(); }
      else { g.fillStyle = rgba(p.col, a); g.fillRect(p.x, p.y, p.size, p.size); }
    });
    g.globalCompositeOperation = 'source-over';
    g.restore();
    J.drawFlash(g, w, h);
    const fade = m === 'dead' ? 1 - clamp((performance.now() - crashed - 700) / 300, 0, 1) : 1;
    hud.draw(g, w, h, m, score, { font: '600 {px}px "General Sans", system-ui, sans-serif', ink: '#fff4fb', shade: 'rgba(255,120,200,.25)', glow: 24 * kick, glowColor: rgba(sec), alpha: fade });
  }
  // gates (equalizer stacks: bars that pump with the kick) and the spark; tint overrides every colour for the split
  function layer(tint, dx, kick) {
    g.save(); g.translate(dx, 0);
    const bh = 9 * u, gapb = 5 * u;
    gates.forEach(gt => {
      const x = gx(gt); if (x < -HW() * 2 || x > w + HW() * 2) return;
      const col = tint || gt.col, bar = tint || gt.sat, top = gt.gy - gt.gap / 2, bot = gt.gy + gt.gap / 2;
      for (const dir of [-1, 1]) {
        let y = dir < 0 ? top : bot, i = 0;
        while (dir < 0 ? y > -bh : y < h + bh) {
          const near = Math.exp(-i * .35), wob = .72 + .28 * Math.sin(gt.seed + i * 1.7 + wclock * 3), bw = HW() * (wob + near * .3 * kick + .1);
          g.fillStyle = rgba(near > .5 ? mix(bar, col, near) : bar, Math.min(1, (.3 + .6 * near + .35 * gt.flash * near) * (tint ? .8 : 1)));
          g.fillRect(x - bw, dir < 0 ? y - bh : y, bw * 2, bh);
          y += dir * (bh + gapb); i++;
        }
        // the edge bar glows
        g.fillStyle = rgba(col, .18 + .25 * kick + .4 * gt.flash); g.fillRect(x - HW() * 1.3, (dir < 0 ? top - bh : bot) - 4 * u, HW() * 2.6, bh + 8 * u);
      }
    });
    // the spark: a trail, a glow and a hot core, squashed on a tap
    const r = RAD(), sc = tint || NEON[Math.floor(Math.max(0, passed) / 8) % NEON.length];
    g.globalCompositeOperation = 'lighter';
    hero.trail.forEach((p, i) => { const a = (1 - i / hero.trail.length) * .5 * hero.dim; g.fillStyle = rgba(sc, a); g.beginPath(); g.arc(p.x, p.y, r * (1 - i / 50), 0, TAU); g.fill(); });
    if (hero.dim > .01) {
      const gl = g.createRadialGradient(X, hero.y, 0, X, hero.y, r * 4); gl.addColorStop(0, rgba(sc, .8 * hero.dim)); gl.addColorStop(1, rgba(sc, 0));
      g.fillStyle = gl; g.fillRect(X - r * 4, hero.y - r * 4, r * 8, r * 8);
      g.save(); g.translate(X, hero.y); g.scale(1 + hero.sq * .35, 1 - hero.sq * .3);
      g.fillStyle = tint ? rgba(tint) : `rgba(255,255,255,${hero.dim})`; g.beginPath(); g.arc(0, 0, r * .7, 0, TAU); g.fill(); g.restore();
    }
    g.globalCompositeOperation = tint ? 'lighter' : 'source-over';
    g.restore();
  }
  return W;
}
