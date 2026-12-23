// Flight: one endless run through worlds that change around you. ?arcade=flight
//   &world=kiln   start in that world. A retry stays in the world you crashed in; crossing it opens the next
//   &debug=1      hit boxes and where runs end       &fresh=1  forget the journey and start over
//   &pilot=1      the autopilot keeps flying after you start (for tests and recordings)
// flight/sim.js is the game (deterministic, no drawing). flight/sheets.js lists the worlds; flight/worlds/<id>.js draws one.
// This file joins them: it streams the worlds, draws the seam, keeps the journey, and speaks the shell's interface (kit.js).
import { TAU, clamp, lerp, toward, rng, rand, juice, particles, scorer, hex } from './kit.js';
import { makeSim, worldAt, seamX, centre, BEAT, R, SPACE, BLEND, COST, FULL } from './flight/sim.js';
import { SHEETS } from './flight/sheets.js';
import { band } from './flight/music.js';
import { makeHost } from './flight/host.js';

export default function create(shell) {
  const g = shell.ctx, H = makeHost('site'), J = juice(shell.reduced), fx = particles(), hud = scorer(), B = band();
  const Qs = new URLSearchParams(location.search), DEBUG = Qs.has('debug'), PILOT = Qs.has('pilot'), N = SHEETS.length;
  let w = 0, h = 0, dpr = 1, k0 = 1, W = 0, X = 0, Xb = 0, lead = 0, t = 0;

  /* ---- the journey: an endless, repeatable order of worlds. The first lap is hand-ordered; later laps shuffle and change light ---- */
  let trip = Qs.has('fresh') ? null : H.load('pb-flight2', null);
  if (!trip || typeof trip.pos !== 'number') trip = { seed: 1 + Math.floor(Math.random() * 1e9), pos: 0 };
  const laps = [SHEETS.map((_, i) => i)];
  function lap(n) {
    for (let i = laps.length; i <= n; i++) { const r = rng(trip.seed + i * 7919), a = laps[0].slice(); for (let q = N - 1; q > 0; q--) { const z = Math.floor(r() * (q + 1)); [a[q], a[z]] = [a[z], a[q]]; } if (a[0] === laps[i - 1][N - 1]) a.push(a.shift()); laps.push(a); }
    return laps[n];
  }
  const turns = new Map();                      // how many times each world has been turned over by a break, this run
  const want = SHEETS.findIndex(s => s.id === Qs.get('world')); if (want >= 0) trip.pos = want;
  const at = pos => { const n = Math.floor(pos / N); return { sheet: SHEETS[lap(n)[pos % N]], v: (n + (turns.get(pos) || 0)) % 3 }; };

  /* ---- the stream: each world's drawing code loads ahead of its seam and is dropped once it's behind ---- */
  const art = new Map(), PLAIN = { ink: '#ffffff', shade: 'rgba(0,0,0,.4)', dust: ['#ffffff'], draw(c, V) { c.fillStyle = '#20242c'; c.fillRect(0, 0, V.W, 1000); c.fillStyle = '#e8e4da'; for (const gt of V.gates) { c.fillRect(gt.sx - gt.hw, 0, gt.hw * 2, gt.gy - gt.gap / 2); c.fillRect(gt.sx - gt.hw, gt.gy + gt.gap / 2, gt.hw * 2, 1000); } c.beginPath(); c.arc(V.X, V.hero.y, R, 0, TAU); c.fill(); } };
  const built = [];
  function need(pos, more = 0) {
    const { sheet, v: v0 } = at(pos), v = (v0 + more) % 3, key = sheet.id + v; let e = art.get(key);
    if (!e) { e = { paint: null, mod: null, key }; art.set(key, e); import(`./flight/worlds/${sheet.id}.js`).then(m => { e.mod = m.default; build(e, v); if (pos === trip.pos) dress(); }).catch(er => console.warn('flight', sheet.id, er)); }
    else if (!e.paint && e.mod) build(e, v);
    return e.paint || PLAIN;
  }
  function build(e, v) { if (!w) return; const a = performance.now(); e.paint = e.mod({ px: k0 * dpr }, v); built.push([e.key, +(performance.now() - a).toFixed(1)]); }
  function ahead(pos) { for (let i = 0; i < 3; i++) need(pos + i); need(pos, 1); const keep = new Set([-1, 0, 1, 2].filter(i => pos + i >= 0).flatMap(i => { const a = at(pos + i); return [0, 1, 2].map(q => a.sheet.id + (a.v + q) % 3); })); for (const key of [...art.keys()]) if (!keep.has(key)) art.delete(key); }

  /* ---- the run ---- */
  let S = null, acc = 0, pend = false, press = false, pops = [], shards = [], wave = null, hit = null, breakAt = -9, told = '', toldAt = -9, dropped = 0, lastCam = 0, px = 0, py = 0, world = 0, crashedAt = 0, fall = 0, seamAt = -1;
  const hero = { y: 450, vy: 0, a: 0, tap: 0, q: 0, spin: 0, wind: 0, roll: 0, ground: false, burst: 0, dead: false }, trail = [];
  const pos = () => trip.pos + world, sheet = () => at(pos()).sheet;
  function fresh() {
    const p0 = trip.pos; turns.clear(); pops = []; shards = []; wave = hit = null; lead = 0; X = Xb;
    S = makeSim({ seed: 1 + Math.floor(Math.random() * 2e9), worlds: j => ({ ...at(p0 + j).sheet, level: p0 + j }) });
    world = 0; acc = 0; pend = false; px = S.x; py = S.y; seamAt = -1; trail.length = 0; fx.clear(); J.reset();
    Object.assign(hero, { y: S.y, vy: 0, a: 0, tap: 0, q: 0, spin: 0, roll: 0, ground: false, burst: 0, dead: false });
    if (w) { ahead(p0); dress(); }
  }
  // the shell's cards take the colours of the world behind them
  const light = c => { const [r, q, b] = c[0] === '#' ? hex(c) : [255, 255, 255]; return r * .3 + q * .59 + b * .11 > 140; };
  function dress(P = need(pos())) {
    const up = light(P.ink), box = shell.canvas.parentElement; if (!box) return;
    [['--wi', P.ink], ['--wo', up ? 'rgba(10,9,16,.62)' : 'rgba(255,252,244,.8)'], ['--wc', up ? 'rgba(10,9,16,.86)' : 'rgba(255,252,244,.95)'], ['--wb', P.ink], ['--wbi', up ? '#14121a' : '#fffdf6'], ['--wb2', up ? 'rgba(255,255,255,.18)' : 'rgba(20,18,26,.12)']].forEach(([n, v]) => box.style.setProperty(n, v));
  }

  /* ---- where runs end, kept on this device only ---- */
  const LOG = 'pb-flight-log';
  function record() {
    const i = S.gates.findIndex(gt => !gt.passed), gt = S.gates[i], first = gt && gt.i === 0 && gt.j > 0, rest = gt && gt.x - S.x > SPACE;
    const L = H.load(LOG, []); L.push({ w: sheet().id, g: S.score, s: worldAt(S.x), at: rest && world ? 'seam' : first ? 'first' : 'gate' }); H.save(LOG, L.slice(-400));
  }

  /* ---- three things to do in every world, kept once done ---- */
  const GOALS = [['cross', 'Cross it'], ['five', 'Break 5 walls at once'], ['row', 'Catch 30 in a row']], marks = H.load('pb-flight-marks', {});
  function mark(id, key) { const M = marks[id] || (marks[id] = {}); if (M[key]) return; M[key] = 1; H.save('pb-flight-marks', marks); say(GOALS.find(q => q[0] === key)[1] + ' ✓'); B.gold(); }
  function say(s) { told = s; toldAt = t; }

  // a finger or a key coming up ends a hold, wherever it happens
  const up = () => { press = false; };
  for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, up); addEventListener('keyup', e => { if (e.code === 'Space' || e.key === 'Enter') up(); }, true);

  let runPos = trip.pos;
  const W0 = {
    overAfter: 650,
    // the shell hands over its cards' text
    card(how, note, tap) { const q = sheet(), M = marks[q.id] || {}; how.textContent = `${tap ? q.how : q.how.replace(/\bTap\b/, 'Click').replace(/\btap\b/, 'click')} Catch the ${q.bits}. Hold to let them go and break through walls.`; note.textContent = GOALS.map(([k, s]) => (M[k] ? '✓ ' : '○ ') + s).join('  '); },
    over(big, note, score, best) { big.textContent = `${score}`; note.textContent = (score && score >= best ? 'Your best yet.' : `Your best is ${best}.`) + (dropped >= COST ? ` You still had ${Math.floor(dropped / COST)} ${dropped >= COST * 2 ? 'walls’ worth' : 'wall’s worth'} to spend.` : ''); },
    ui: { ink: '#fff', over: 'rgba(10,9,16,.62)', btn: '#fff', btnInk: '#14121a', btn2: 'rgba(255,255,255,.18)' },
    get muted() { return B.S.muted; },
    size(a, b, d) { w = a; h = b; dpr = d || 1; k0 = h / 1000; W = w / k0; Xb = X = clamp(W - 950, W * .24, W * .42); art.forEach(e => { e.paint = null; }); if (!S) fresh(); },
    reset() { fresh(); },
    flap() { if (!hero.dead) { pend = true; press = true; } },
    auto() { return false; },                    // the autopilot plans inside step(), on the simulation's own ticks
    step(k, m) {
      const ev = { pass: 0, hit: false }, kk = J.tick(k); t += kk / 60; if (!w) return ev;
      hero.tap = Math.max(0, hero.tap - hero.tap * .1 * kk - .004 * kk); hero.wind += (hero.tap * .9 + .02) * kk; fx.step(kk);
      const blend = world ? clamp((S.x - seamX(world - 1)) / BLEND, 0, 1) : 1;
      B.tick(at(Math.max(0, pos() - 1)).sheet.music, sheet().music, world && blend < 1 ? blend : 1, m === 'you' ? S.tail / FULL : 0, m === 'you' && !!S.burst);
      lead = toward(lead, S.burst ? 90 : 0, S.burst ? .12 : .05, kk); X = Xb + lead; hero.burst = toward(hero.burst, S.burst ? 1 : 0, .2, kk);
      for (const p of shards) { p.age += kk / 60; p.vy += .5 * kk; p.x += p.vx * kk; p.y += p.vy * kk; p.a += p.va * kk; } shards = shards.filter(p => p.age < p.life); pops = pops.filter(p => t - p.t < p.life);
      if (m === 'ready') { hero.y = S.y + Math.sin(t * 2.4) * 9; hero.a = Math.cos(t * 2.4) * .06; if (Math.sin(t * 2.4) > .985) hero.tap = Math.max(hero.tap, .5); hero.q = 0; hero.roll += .02 * kk; pend = false; return ev; }
      if (hero.dead) { const s = sheet().flip ? -1 : 1; fall += 34 * kk * s; hero.y = clamp(hero.y + fall * kk / 60, -90, 1090); hero.spin += .11 * kk; return ev; }
      acc += kk * 2;
      while (acc >= 1) {
        acc--; px = S.x; py = S.y;
        const live = m === 'you', id = sheet().id; let tap = pend, hold = press; pend = false;
        if (!live || PILOT) ({ tap, hold } = S.pilot(live ? 40 : 24));
        if (tap) { hero.tap = 1; if (live) { B.tap(sheet().music); puff(); } }
        const r = S.step(tap, hold);
        if (S.tick % (S.burst ? 2 : 4) === 0) { trail.unshift({ x: S.x, y: S.y, q: S.q }); if (trail.length > 90) trail.pop(); }
        if (r.got) { const n = S.tail; if (live) { B.piece(S.chain, sheet().music); if (n % COST === 0 && n) B.ready(n / COST); if (S.chain === 30) mark(id, 'row'); } spark(n % COST === 0 && !S.burst); }
        if (r.miss > 5 && live) B.miss();
        if (r.land) { if (live) B.land(Math.min(1, r.land / 700), sheet().music); dust(r.land); }
        if (r.start) begin(live);
        for (const q of r.smash) { shatter(q, live); if (q.k === 5 && live) mark(id, 'five'); }
        if (r.end) { if (live) B.settle(); if (r.end.k > 1) pops.push({ s: `${r.end.k} walls  +${r.end.pts}`, big: true, x: W / 2, y: 250, t, life: 1.3 }); }
        if (r.pass) { ev.pass += r.pass; if (live && !r.smash.length) B.gap(); }
        if (S.world !== world) { if (live) mark(at(pos()).sheet.id, 'cross'); world = S.world; seamAt = t; if (live) B.seam(); (window.requestIdleCallback || setTimeout)(() => ahead(pos())); }
        if (live && sheet().beat && S.tick % BEAT === 0) B.clock();
        if (r.hit) { if (live) { ev.hit = true; acc = 0; break; } fresh(); break; }
        if (r.smash.length && J.stop > 0) break;      // let the hit land before going on
      }
      const f = clamp(acc, 0, 1); hero.y = lerp(py, S.y, f); hero.vy = S.vy; hero.q = S.q; hero.ground = S.ground;
      hero.roll += (S.ground ? .19 : S.burst ? .34 : .07) * kk;
      hero.a = toward(hero.a, S.burst || S.ground ? 0 : clamp(S.vy / 1500, -.42, .6), .22, kk);
      return ev;
    },
    crash() {
      record(); hero.dead = true; press = false; dropped = S.tail; S.burst = null; fall = S.vy * .3 - (sheet().flip ? -260 : 260); crashedAt = performance.now();
      J.hit(.62, .3, 90); B.hit(); const D = need(pos()).dust;
      for (let i = 0; i < 26; i++) { const a = rand(0, TAU), v = rand(2, 9); fx.add({ x: X, y: hero.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .16, drag: .965, life: rand(.4, 1), size: rand(4, 11), spin: rand(-.2, .2), a, col: D[i % D.length] }); }
      // everything you were carrying scatters
      const at0 = live(); beads((q, x, y, big) => fx.add({ x, y, vx: rand(-5, 6), vy: rand(-11, -2), g: .42, drag: .985, life: rand(.7, 1.3), size: big ? 17 : 9, spin: rand(-.3, .3), col: at0.piece || at0.dust[1] })); S.tail = 0;
      dress();
      // crossing a world is what opens the next one: a retry starts where you fell
      trip.pos += world; world = -1; H.save('pb-flight2', trip);
    },
    audio(on) { on ? B.start() : B.stop(); },
    mute(on) { B.S.mute(on); },
    draw,
    get debug() { return { world: at(Math.max(0, pos())).sheet.id, pos: trip.pos, j: world, x: S.x, y: S.y, tick: S.tick, score: S.score, hash: S.hash, seed: S.seed, taps: S.taps, ups: S.ups, tail: S.tail, chain: S.chain, burst: S.burst && S.burst.k, level: trip.pos, from: runPos, route: Array.from({ length: worldAt(S.x) + 3 }, (_, q) => at(runPos + q).sheet.id), X, W, built, gates: S.gates.map(q => ({ sx: q.x - S.x + X, gy: centre(q, S.tick), gap: q.gap, hw: q.hw })) }; },
  };
  const bits = P => P.chip || P.dust;
  const live = () => need(world < 0 ? runPos + worldAt(S.x) : pos());
  function spark(big) { const P = live(), col = P.piece || P.dust[1]; for (let i = 0; i < (big ? 12 : 4); i++) { const a = rand(0, TAU), v = rand(1.5, big ? 8 : 4); fx.add({ x: X + 14, y: hero.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: .9, life: rand(.2, big ? .5 : .34), size: rand(3, big ? 9 : 5.5), a, spin: .15, col }); } }
  function dust(v) { const D = bits(live()); for (let i = 0; i < 3 + v / 110; i++) fx.add({ x: X + rand(-14, 14), y: hero.y + R, vx: rand(-4, 2.5), vy: rand(-2.4, -.2), g: .1, drag: .93, life: rand(.2, .45), size: rand(3, 6), col: D[i % D.length] }); }
  // a break begins: the world turns over in a ring that grows from the hero
  function begin(on) {
    const p = pos(); breakAt = t; if (on) { B.burst(); H.save('pb-flight-held', 1); J.hit(.3, .18, 50); }
    if (!shell.reduced) wave = { pos: p, t, old: need(p) }; turns.set(p, (turns.get(p) || 0) + 1); need(p); if (on) dress(); (window.requestIdleCallback || setTimeout)(() => ahead(p));
  }
  // a wall comes apart where it was put together. A world that can draw one wall by itself (wall) says where that is, and each
  // piece is cut from a clean drawing of it; the others are cut into blocks from the last frame
  const pool = [0, 1, 2, 3].map(() => document.createElement('canvas')); let used = 0;
  function shatter({ gt, k, pts }, on) {
    const P = wave && t - wave.t < .12 ? wave.old : live(), own = !!P.wall, s = k0 * dpr, ww = gt.hw * 2 + (own ? 64 : 20), q = Math.min(1, (own ? 2 : 1.1) / s), z = s * q, c = pool[used++ % 4], cc = c.getContext('2d'), x0 = gt.x - ww / 2, cy = centre(gt, S.tick), sp = 8 + k * 1.4;
    c.width = Math.ceil(ww * z); c.height = Math.ceil(1000 * z); if (!own) cc.drawImage(shell.canvas, (x0 - lastCam) * s, 0, ww * s, 1000 * s, 0, 0, c.width, c.height);
    for (const d of [-1, 1]) {
      const lip = cy + d * gt.gap / 2, L = d < 0 ? lip : 1000 - lip; let cuts;
      if (own) { cc.setTransform(z, 0, 0, z * d, ww / 2 * z, lip * z); cuts = P.wall(cc, { hw: gt.hw, n: gt.n, seed: gt.seed }, L + 40).filter(y => y < L - 20); if (P.fray) for (const y of cuts.slice(1)) for (let x = -44; x < 44; x += 5) { const e = rand(3, 13); cc.clearRect(x, y - e, 2.6, e + rand(3, 13)); } }
      else { const n = Math.max(1, Math.round(L / 74)); cuts = Array.from({ length: n }, (_, i) => i * L / n); }
      cuts.push(L);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const h = cuts[i + 1] - cuts[i], y = lip + d * (cuts[i] + h / 2), dy = (y - S.y) / 260, n = 1 / (1 + dy * dy), cols = own ? (P.fray && n > .6 ? 2 : 1) : Math.max(2, Math.round(ww / 62)), cw = ww / cols;
        for (let u = 0; u < cols; u++) shards.push({ c, u: u * cw * z, v: (y - h / 2) * z, cw: cw * z, ch: h * z, w: cw, h, x: x0 + (u + .5) * cw, y, vx: rand(2, 6) + sp * n * (1 + u * .3), vy: (dy < 0 ? -1 : 1) * rand(1, 3 + 7 * n) - 4 * n, a: 0, va: rand(.02, .13) * (rand(-1, 1) < 0 ? -1 : 1) * (.4 + n), age: 0, life: rand(1, 1.4), n, col: P.strand });
      }
    }
    if (own) cc.setTransform(1, 0, 0, 1, 0, 0);
    const D = bits(live()); for (let i = 0; i < 18; i++) fx.add({ x: X + 20, y: hero.y + rand(-60, 60), vx: rand(2, 16), vy: rand(-10, 8), g: .2, drag: .95, life: rand(.3, .8), size: rand(5, 14), spin: rand(-.3, .3), a: rand(0, 3), col: D[i % D.length] });
    hit = { t, k };
    pops.push({ s: `+${pts}`, x: gt.x, y: S.y < 400 ? S.y + 138 : S.y - 126, to: S.y < 400 ? 60 : -60, t, life: .9, k, course: true });
    J.hit(.26 + k * .06, .05 + k * .02, 38 + k * 9); if (on) B.smash(k);
  }
  // what the hero carries: a big bead for each wall it can break, then the loose ones, along the path it flew
  function beads(f) {
    const big = Math.floor(S.tail / COST), n = big + S.tail % COST; let i = 0, y = hero.y;
    for (let q = 0; q < n; q++) { const d = q < big ? 46 + q * 28 : 46 + big * 28 + (q - big) * 15 - (big ? 6 : 0); while (i < trail.length && S.x - trail[i].x < d) i++; const p = trail[i] || trail[trail.length - 1], o = trail[i - 1] || { x: S.x, y: hero.y }; if (p) y = o.x > p.x ? lerp(o.y, p.y, clamp((o.x - S.x + d) / (o.x - p.x), 0, 1)) : p.y; f(q, X - d, y, q < big); }
  }
  function gem(P, x, y, r, big, ph) {
    g.save(); g.translate(x, y); if (P.bit) P.bit(g, r, big, t, ph); else {
      g.rotate(Math.sin(t * 2 + ph) * .3); for (const [z, col] of [[1.5, P.halo || (light(P.ink) ? 'rgba(12,8,20,.85)' : '#fffaf0')], [1.12, light(P.ink) ? '#fff' : '#14121a'], [.82, P.piece || P.dust[1]]]) { g.beginPath(); g.moveTo(0, -r * z * 1.15); g.lineTo(r * z, 0); g.lineTo(0, r * z * 1.15); g.lineTo(-r * z, 0); g.closePath(); g.fillStyle = col; g.fill(); }
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(-r * .2, -r * .3, r * .2, 0, TAU); g.fill(); }
    g.restore();
  }
  function puff() { const D = bits(need(pos())); for (let i = 0; i < 4; i++) fx.add({ x: X - 22, y: hero.y + 8, vx: rand(-4, -1.5), vy: rand(-.6, 2) * (sheet().flip ? -1 : 1), drag: .93, life: rand(.2, .45), size: rand(3, 6), a: rand(0, 3), spin: .1, col: D[i % D.length] }); }

  /* ---- drawing: every world in view, cut along the seams between them. The hero is drawn inside each, so it changes as the seam crosses it ---- */
  // The seam is a skin between two worlds: the hero's nose stretches it, then it snaps past and shivers.
  function bulge(sx) { const d = X - sx + 34; return d < 0 ? 0 : d < 84 ? d : 84 * Math.exp((84 - d) / 62) * Math.cos((d - 84) / 17); }
  function edge(sx, back, dx = 0, wob = 0, ph = 0) {
    const b = bulge(sx), hy = hero.y;
    for (let i = 0; i <= 50; i++) { const y = (back ? 50 - i : i) * 20.8 - 20, q = (y - hy) / 74; g.lineTo(sx + dx + Math.sin(y * .011 + t * 1.8) * 17 + Math.sin(y * .029 - t * 2.7) * 7 + (b ? b * Math.exp(-q * q) : 0) + (wob ? wob * Math.sin(y * .0165 + ph + t * 1.5) : 0), y); }
  }
  // what it's made of: a loose braid of both worlds' colours around one bright line, laid over the old world with a shadow
  function shadow(sx) { for (let i = 0; i < 8; i++) { const lw = 118 - i * 13, al = .016 + i * .005, dx = -16 + i * 1.4; g.beginPath(); edge(sx, false, dx); g.strokeStyle = `rgba(8,4,16,${al})`; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); } }
  function braid(sx, A, B) {
    g.lineJoin = g.lineCap = 'round'; const cols = [A.dust[0], B.dust[0], A.dust[1 % A.dust.length], B.dust[1 % B.dust.length], B.dust[2 % B.dust.length]], hot = Math.exp(-Math.abs(X - sx) / 130);
    g.beginPath(); edge(sx); g.strokeStyle = `rgba(255,255,255,${.05 + hot * .03})`; for (let i = 0; i < 5; i++) { g.lineWidth = 62 + hot * 34 - i * 10; g.stroke(); }
    cols.forEach((col, i) => { const w = 11 + (i % 3) * 3; g.beginPath(); edge(sx, false, 1.5, w, i * 1.257); g.strokeStyle = 'rgba(10,6,20,.3)'; g.lineWidth = 9.5; g.stroke(); g.strokeStyle = col; g.lineWidth = 6.4; g.stroke(); });
    g.beginPath(); edge(sx); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 9 + hot * 5; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 4.6; g.stroke();
    g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const u = (i / 9 + t * (.05 + i % 3 * .025)) % 1, y = 1040 - u * 1080, q = (y - hero.y) / 74, x = sx + Math.sin(y * .011 + t * 1.8) * 17 + Math.sin(y * .029 - t * 2.7) * 7 + bulge(sx) * Math.exp(-q * q) + Math.sin(i * 2.4 + t * 1.3) * 26, z = 3 + 3.4 * Math.abs(Math.sin(t * 3 + i * 1.9)); g.beginPath(); g.moveTo(x, y - z * 2.2); g.quadraticCurveTo(x, y, x + z, y); g.quadraticCurveTo(x, y, x, y + z * 2.2); g.quadraticCurveTo(x, y, x - z, y); g.quadraticCurveTo(x, y, x, y - z * 2.2); g.fill(); }
  }
  let worn = null, shownScore = -1, popAt = 0;
  function draw(m, score) {
    if (!w || !S) return;
    const live_ = world < 0 ? worldAt(S.x) : world, p0 = world < 0 ? runPos : (runPos = trip.pos);
    const f = clamp(acc, 0, 1), x = hero.dead || m === 'ready' ? S.x : lerp(px, S.x, f), cam = lastCam = x - X, tick = S.tick + (m === 'ready' ? t * 120 : hero.dead ? 0 : f - 1);
    const pts = m === 'ready' ? Array.from({ length: 40 }, (_, i) => ({ sx: X - i * 10, y: S.y + Math.sin((t - i / 30) * 2.4) * 9, q: 60 })) : trail.map(p => ({ sx: p.x - cam, y: p.y, q: p.q }));
    const [ox, oy] = J.shake(16);
    g.save(); g.scale(k0, k0); g.translate(ox, oy);
    const cuts = [], seen = []; let tail = 0; if (S.tail && !hero.dead) beads((q, bx) => { tail = X - bx + 8; });
    for (let j = worldAt(Math.max(0, cam - 40)); ; j++) {
      const a = j ? seamX(j - 1) - cam : -1e4, b = seamX(j) - cam; if (a > W + 60) break;
      const P = need(p0 + j), V = { W, X, t, cam: cam + 4000 - (j ? seamX(j - 1) : 0) + j * 137, beat: tick / BEAT, hero, trail: pts, tail, gates: S.gates.filter(q => q.j === j && !q.broken).map(q => ({ sx: q.x - cam, gy: centre(q, tick), gap: q.gap, hw: q.hw, i: q.i, n: q.n, seed: q.seed, passed: q.passed, lamp: q.lamp && { sx: q.lamp.x - cam, y: q.lamp.y } })) };
      g.save();
      if (a > -120 || b < W + 60) { g.beginPath(); a > -120 ? edge(a) : (g.moveTo(-60, -60), g.lineTo(-60, 1060)); b < W + 60 ? edge(b, true) : (g.lineTo(W + 60, 1060), g.lineTo(W + 60, -60)); g.closePath(); g.clip(); }
      const wv = wave && wave.pos === p0 + j ? (t - wave.t) / .7 : 1;
      if (wv < 1 && wave.old !== P) {
        wave.old.draw(g, V); const rad = 40 + wv * wv * (3 - 2 * wv) * W * 1.15; g.save(); g.beginPath(); g.arc(X, hero.y, rad, 0, TAU); g.clip(); P.draw(g, V); g.restore();
        for (const [lw, col] of P.crisp ? [[40, P.halo], [28, P.ink], [18, P.halo], [9, P.ink]] : [[46, 'rgba(255,255,255,.16)'], [20, 'rgba(255,255,255,.4)'], [7, '#fff']]) { g.beginPath(); g.arc(X, hero.y, rad, 0, TAU); g.strokeStyle = col; g.lineWidth = lw * (1 - wv * .6); g.stroke(); }
      } else P.draw(g, V);
      if (b < W + 120) shadow(b); g.restore();
      seen.push([P, a, b]); if (a > -60) cuts.push([a, need(p0 + j - 1), P]);
    }
    for (const [a, A, B] of cuts) braid(a, A, B);
    // pieces on the course, then what you carry, then walls coming apart
    if (m !== 'dead') for (const bt of S.bits) { const sx = bt.x - cam; if (bt.got || sx < -40) continue; if (sx > W + 40) break; const y = bt.gt ? centre(bt.gt, tick) + bt.y : bt.y; const G = need(p0 + worldAt(bt.x)); g.globalAlpha = bt.gone && !G.crisp ? .3 : 1; gem(G, sx, y + Math.sin(t * 3 + bt.n) * 3, bt.gone && G.crisp ? 4 : 11, false, bt.n); g.globalAlpha = 1; }
    const now = need(p0 + live_), pc = now.piece || now.dust[1];
    if (hero.burst > .02) {
      // the rush: long tapered lines above and below the flight line, and ribbons off the hero's back
      const u = hero.burst; g.fillStyle = now.rush || 'rgba(255,255,255,.5)';
      for (let i = 0; i < 12; i++) { const z = 60 + (i * 379) % 880, L = 200 + (i * 97) % 300, sx = W + 200 - ((t * (1700 + (i * 61) % 900) + i * 313) % (W + 900)), e = (2 + i % 3) * u; if (Math.abs(z - hero.y) < 90) continue; g.beginPath(); g.moveTo(sx, z); g.quadraticCurveTo(sx + L * .3, z - e * 2, sx + L, z); g.quadraticCurveTo(sx + L * .3, z + e * 2, sx, z); g.fill(); }
      for (let i = 0; i < 5; i++) { const n = [0, 4, 1, 3, 2][i], o = (n - 2) * 13, len = (300 - Math.abs(n - 2) * 46 + 40 * Math.sin(t * 30 + n * 2)) * u, f = Math.sin(t * 24 + n * 1.7) * 9, D = now.dust; g.beginPath(); g.moveTo(X - 20, hero.y + o * .5); g.bezierCurveTo(X - 60, hero.y + o * 1.7 - 12, X - len * .6, hero.y + o * 1.5 + f - 7, X - len, hero.y + o * 1.3 + f); g.bezierCurveTo(X - len * .6, hero.y + o * 1.5 + f + 7, X - 60, hero.y + o * 1.7 + 12, X - 20, hero.y + o * .5); g.fillStyle = D[(2 + Math.abs(n - 2) * 2) % 3 % D.length]; g.fill(); }
    }
    if (S.tail && !hero.dead) {
      const pt = []; beads((q, bx, by, big) => pt.push([bx, by, big]));
      g.beginPath(); g.moveTo(X - 20, hero.y); pt.forEach(([bx, by]) => g.lineTo(bx, by)); g.strokeStyle = now.cord || pc; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke();
      for (let q = pt.length - 1; q >= 0; q--) gem(now, pt[q][0], pt[q][1], pt[q][2] ? 16 + (S.tail >= FULL ? Math.sin(t * 14 + q) * 2.4 : 0) : 6.5, pt[q][2], q);
    }
    for (const p of shards) {
      const e = clamp((p.life - p.age) * 6, 0, 1), sx = p.x - cam;
      if (p.col && p.n > .25) { const l = Math.min(1, p.age * 4) * e, dir = Math.atan2(-p.vy, -p.vx); g.beginPath(); g.moveTo(sx, p.y); for (let i = 1; i <= 26; i++) { const z = i * 5.4 * l, w = Math.sin(i * .58 - t * 12 + p.w) * i * .9 * l; g.lineTo(sx + Math.cos(dir) * z - Math.sin(dir) * w, p.y + Math.sin(dir) * z + Math.cos(dir) * w); } g.strokeStyle = p.col; g.lineWidth = 3.6; g.lineCap = g.lineJoin = 'round'; g.stroke(); }
      g.save(); g.translate(sx, p.y); g.rotate(p.a); g.scale(e, e); g.drawImage(p.c, p.u, p.v, p.cw, p.ch, -p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    }
    // the blow itself: a crown of spikes round the hero, open in the middle so you never lose it
    const hu = hit ? (t - hit.t) / .2 : 1;
    if (hu < 1 && !hero.dead) {
      const r0 = 50 + hu * 90, r1 = (118 + hit.k * 16) * (1 + hu * .5), n = 13;
      g.beginPath(); for (let i = 0; i < n; i++) { const a = (i + .3 * Math.sin(i * 7 + hit.k)) * TAU / n, R1 = r0 + (r1 - r0) * (.55 + .45 * Math.abs(Math.sin(i * 2.3 + hit.k))), b = .13 * (1 - hu); g.moveTo(X + 8 + Math.cos(a - b) * r0, hero.y + Math.sin(a - b) * r0); g.lineTo(X + 8 + Math.cos(a) * R1, hero.y + Math.sin(a) * R1); g.lineTo(X + 8 + Math.cos(a + b) * r0, hero.y + Math.sin(a + b) * r0); g.closePath(); }
      g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = now.halo || (light(now.ink) ? 'rgba(12,8,20,.8)' : '#fffaf0'); g.stroke(); g.fillStyle = now.flare || pc; g.fill();
    }
    fx.list.forEach(p => { g.save(); g.translate(p.x, p.y); g.rotate(p.a || 0); const u = 1 - p.age / p.life, z = now.crisp ? p.size * Math.min(1, u * 1.8) : p.size; if (!now.crisp) g.globalAlpha = u; g.fillStyle = p.col; g.fillRect(-z / 2, -z / 2, z, z); g.restore(); });
    const P = need(p0 + live_), up = light(P.ink);
    // the world's name, once, as you enter
    const since = m === 'ready' ? 1 : seamAt >= 0 && !hero.dead ? t - seamAt : 9, al = m === 'ready' ? 1 : clamp(since * 2, 0, 1) * clamp(3.2 - since, 0, 1);
    if (al > 0 && m !== 'dead') { g.globalAlpha = al; g.font = `600 ${Math.max(30, 15 / k0)}px "General Sans", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = up ? 'rgba(10,9,16,.55)' : 'rgba(255,252,244,.9)'; const s = at(p0 + live_).sheet.name; g.strokeText(s, W / 2, 925); g.fillStyle = P.ink; g.fillText(s, W / 2, 925); g.globalAlpha = 1; }
    if (m === 'you') {
      const word = (s, x, y, size, a, z = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(z, z); g.font = `700 ${size}px "General Sans", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .3; g.strokeStyle = P.halo || (up ? 'rgba(10,9,16,.8)' : 'rgba(255,252,244,.95)'); g.strokeText(s, 0, 0); g.fillStyle = P.ink; g.fillText(s, 0, 0); g.restore(); };
      for (const p of pops) { const u = (t - p.t) / p.life; const out = clamp((1 - u) * (now.crisp ? 8 : 3), 0, 1); word(p.s, p.course ? p.x - cam : p.x, p.y + u * (p.to || -60), p.big ? 56 : 44 + p.k * 8, now.crisp ? 1 : out, (now.crisp ? out : 1) + .5 * Math.max(0, 1 - u * 6)); }
      if (t - toldAt < 2) word(told, W / 2, 860, Math.max(34, 17 / k0), clamp((2 - t + toldAt) * 3, 0, 1));
      // until you've done it once, the hero says what to do when there's enough for a wall
      if (S.tail >= COST && !S.burst && !H.load('pb-flight-held', 0)) word('Hold', X, hero.y + (hero.y > 780 ? -92 : 92), 42, 1, 1 + .07 * Math.sin(t * 7));
    }
    if (DEBUG) boxes(cam, tick);
    J.drawFlash(g, W, 1000); g.restore();
    // the score, once per world in view and cut along the seam like everything else, with an outline so a wall can pass under it
    if (score !== shownScore) { if (score > shownScore && shownScore >= 0) popAt = performance.now(); shownScore = score; }
    const alpha = m === 'dead' ? 1 - clamp((performance.now() - crashedAt - 600) / 300, 0, 1) : 1, pop = clamp(1 - (performance.now() - popAt) / 260, 0, 1), px_ = Math.round(clamp(Math.min(w, h) * .13, 54, 104));
    if (m !== 'you' && m !== 'dead') hud.draw(g, w, h, m, score, { ink: P.ink, shade: P.shade });
    else for (const [Q, a, b] of seen) {
      if (a * k0 > w / 2 + px_ * 2.4 || b * k0 < w / 2 - px_ * 2.4) continue;
      g.save();
      if (seen.length > 1) { g.save(); g.scale(k0, k0); g.beginPath(); a > -120 ? edge(a) : (g.moveTo(-60, -60), g.lineTo(-60, 1060)); b < W + 60 ? edge(b, true) : (g.lineTo(W + 60, 1060), g.lineTo(W + 60, -60)); g.closePath(); g.restore(); g.clip(); }
      if (alpha > 0) { const z = 1 + .28 * Math.sin(pop * Math.PI) * pop; g.save(); g.globalAlpha = alpha; g.translate(w / 2, Math.max(64, h * .11) + px_ * .2); g.scale(z, z); g.font = `600 ${px_}px "General Sans", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px_ * .2; g.strokeStyle = Q.halo || (light(Q.ink) ? 'rgba(12,8,20,.72)' : 'rgba(255,252,244,.92)'); g.strokeText(score, 0, 0); g.restore(); }
      hud.draw(g, w, h, m, score, { ink: Q.ink, shade: 'rgba(0,0,0,0)', alpha }); g.restore();
    }
    // the mute and Exit buttons sit top right, so they wear the world that's under them
    const over = seen.length && seen[seen.length - 1][1] < W - 60 / k0 ? seen[seen.length - 1][0] : seen[Math.max(0, seen.length - 2)][0];
    if (m === 'you' && over !== PLAIN && over !== worn) { worn = over; dress(over); } else if (m !== 'you') worn = null;
  }
  function boxes(cam, tick) {
    g.strokeStyle = '#ff00d4'; g.lineWidth = 2; for (const q of S.gates) { const y = centre(q, tick), sx = q.x - cam; g.strokeRect(sx - q.hw, -5, q.hw * 2, y - q.gap / 2 + 5); g.strokeRect(sx - q.hw, y + q.gap / 2, q.hw * 2, 1000); } g.beginPath(); g.arc(X, hero.y, R, 0, TAU); g.stroke();
    const L = H.load(LOG, []), sum = f => L.reduce((a, r) => a + f(r), 0), seams = sum(r => r.s), atSeam = sum(r => r.at !== 'gate'), other = L.length - atSeam, gaps = sum(r => r.g) - seams, pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '–';
    g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(16, 90, 420, 132); g.fillStyle = '#fff'; g.font = '500 22px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    [`runs ${L.length}   seams crossed ${seams}`, `ends at a seam or the gap after  ${pc(atSeam, seams + atSeam)}`, `ends at any other gap           ${pc(other, gaps + other)}`, 'pass: the first is no higher'].forEach((s, i) => g.fillText(s, 28, 122 + i * 28));
  }
  return W0;
}
