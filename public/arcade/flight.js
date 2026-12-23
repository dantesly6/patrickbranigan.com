// Flight: one endless run through worlds that change around you. ?arcade=flight
//   &world=kiln   start in that world        &stay=1   a retry stays in the same world (default: it starts in the next)
//   &debug=1      hit boxes and where runs end       &fresh=1  forget the journey and start over
//   &pilot=1      the autopilot keeps flying after you start (for tests and recordings)
// flight/sim.js is the game (deterministic, no drawing). flight/sheets.js lists the worlds; flight/worlds/<id>.js draws one.
// This file joins them: it streams the worlds, draws the seam, keeps the journey, and speaks the shell's interface (kit.js).
import { TAU, clamp, lerp, toward, rng, rand, juice, particles, scorer, hex } from './kit.js';
import { makeSim, worldAt, seamX, centre, BEAT, HW, R, SPACE, BLEND, X0, GATES, PER } from './flight/sim.js';
import { SHEETS } from './flight/sheets.js';
import { band } from './flight/music.js';
import { makeHost } from './flight/host.js';

export default function create(shell) {
  const g = shell.ctx, H = makeHost('site'), J = juice(shell.reduced), fx = particles(), hud = scorer(), B = band();
  const Qs = new URLSearchParams(location.search), DEBUG = Qs.has('debug'), STAY = Qs.has('stay'), PILOT = Qs.has('pilot'), N = SHEETS.length;
  let w = 0, h = 0, dpr = 1, k0 = 1, W = 0, X = 0, t = 0;

  /* ---- the journey: an endless, repeatable order of worlds. The first lap is hand-ordered; later laps shuffle and change light ---- */
  let trip = Qs.has('fresh') ? null : H.load('pb-flight', null);
  if (!trip || typeof trip.pos !== 'number') trip = { seed: 1 + Math.floor(Math.random() * 1e9), pos: 0 };
  const laps = [SHEETS.map((_, i) => i)];
  function lap(n) {
    for (let i = laps.length; i <= n; i++) { const r = rng(trip.seed + i * 7919), a = laps[0].slice(); for (let q = N - 1; q > 0; q--) { const z = Math.floor(r() * (q + 1)); [a[q], a[z]] = [a[z], a[q]]; } if (a[0] === laps[i - 1][N - 1]) a.push(a.shift()); laps.push(a); }
    return laps[n];
  }
  const want = SHEETS.findIndex(s => s.id === Qs.get('world')); if (want >= 0) trip.pos = want;
  const at = pos => { const n = Math.floor(pos / N); return { sheet: SHEETS[lap(n)[pos % N]], v: n % 3 }; };

  /* ---- the stream: each world's drawing code loads ahead of its seam and is dropped once it's behind ---- */
  const art = new Map(), PLAIN = { ink: '#ffffff', shade: 'rgba(0,0,0,.4)', dust: ['#ffffff'], draw(c, V) { c.fillStyle = '#20242c'; c.fillRect(0, 0, V.W, 1000); c.fillStyle = '#e8e4da'; for (const gt of V.gates) { c.fillRect(gt.sx - HW, 0, HW * 2, gt.gy - gt.gap / 2); c.fillRect(gt.sx - HW, gt.gy + gt.gap / 2, HW * 2, 1000); } c.beginPath(); c.arc(V.X, V.hero.y, R, 0, TAU); c.fill(); } };
  const built = [];
  function need(pos) {
    const { sheet, v } = at(pos), key = sheet.id + v; let e = art.get(key);
    if (!e) { e = { paint: null, mod: null, key }; art.set(key, e); import(`./flight/worlds/${sheet.id}.js`).then(m => { e.mod = m.default; build(e, v); if (pos === trip.pos) dress(); }).catch(er => console.warn('flight', sheet.id, er)); }
    else if (!e.paint && e.mod) build(e, v);
    return e.paint || PLAIN;
  }
  function build(e, v) { if (!w) return; const a = performance.now(); e.paint = e.mod({ px: k0 * dpr }, v); built.push([e.key, +(performance.now() - a).toFixed(1)]); }
  function ahead(pos) { for (let i = 0; i < 3; i++) need(pos + i); const keep = new Set([-1, 0, 1, 2].filter(i => pos + i >= 0).map(i => { const a = at(pos + i); return a.sheet.id + a.v; })); for (const key of [...art.keys()]) if (!keep.has(key)) art.delete(key); }

  /* ---- the run ---- */
  let S = null, acc = 0, pend = false, px = 0, py = 0, world = 0, crashedAt = 0, fall = 0, seamAt = -1;
  const hero = { y: 450, vy: 0, a: 0, tap: 0, q: 0, spin: 0, wind: 0, dead: false }, trail = [];
  const pos = () => trip.pos + world, sheet = () => at(pos()).sheet;
  function fresh() {
    const p0 = trip.pos;
    S = makeSim({ seed: 1 + Math.floor(Math.random() * 2e9), worlds: j => at(p0 + j).sheet });
    world = 0; acc = 0; pend = false; px = S.x; py = S.y; seamAt = -1; trail.length = 0; fx.clear(); J.reset();
    Object.assign(hero, { y: S.y, vy: 0, a: 0, tap: 0, q: 0, spin: 0, dead: false });
    if (w) { ahead(p0); dress(); }
  }
  // the shell's cards take the colours of the world behind them
  const light = c => { const [r, q, b] = c[0] === '#' ? hex(c) : [255, 255, 255]; return r * .3 + q * .59 + b * .11 > 140; };
  function dress(P = need(pos())) {
    const up = light(P.ink), box = shell.canvas.parentElement; if (!box) return;
    [['--wi', P.ink], ['--wo', up ? 'rgba(10,9,16,.62)' : 'rgba(255,252,244,.8)'], ['--wb', P.ink], ['--wbi', up ? '#14121a' : '#fffdf6'], ['--wb2', up ? 'rgba(255,255,255,.18)' : 'rgba(20,18,26,.12)']].forEach(([n, v]) => box.style.setProperty(n, v));
  }

  /* ---- where runs end, kept on this device only ---- */
  const LOG = 'pb-flight-log';
  function record() {
    const i = S.gates.findIndex(gt => !gt.passed), gt = S.gates[i], first = gt && gt.i === 0 && gt.j > 0, rest = gt && gt.x - S.x > SPACE;
    const L = H.load(LOG, []); L.push({ w: sheet().id, g: S.score, s: worldAt(S.x), at: rest && world ? 'seam' : first ? 'first' : 'gate' }); H.save(LOG, L.slice(-400));
  }

  const W0 = {
    overAfter: 900,
    ui: { ink: '#fff', over: 'rgba(10,9,16,.62)', btn: '#fff', btnInk: '#14121a', btn2: 'rgba(255,255,255,.18)' },
    get muted() { return B.S.muted; },
    size(a, b, d) { w = a; h = b; dpr = d || 1; k0 = h / 1000; W = w / k0; X = clamp(W - 950, W * .24, W * .42); art.forEach(e => { e.paint = null; }); if (!S) fresh(); },
    reset() { fresh(); },
    flap() { if (!hero.dead) pend = true; },
    auto() { return false; },                    // the autopilot plans inside step(), on the simulation's own ticks
    step(k, m) {
      const ev = { pass: 0, hit: false }, kk = J.tick(k); t += kk / 60; if (!w) return ev;
      hero.tap = Math.max(0, hero.tap - hero.tap * .1 * kk - .004 * kk); hero.wind += (hero.tap * .9 + .02) * kk; fx.step(kk);
      const blend = world ? clamp((S.x - seamX(world - 1)) / BLEND, 0, 1) : 1;
      B.tick(at(Math.max(0, pos() - 1)).sheet.music, sheet().music, world && blend < 1 ? blend : 1);
      if (m === 'ready') { hero.y = S.y + Math.sin(t * 2.4) * 9; hero.a = Math.cos(t * 2.4) * .06; if (Math.sin(t * 2.4) > .985) hero.tap = Math.max(hero.tap, .5); hero.q = 0; pend = false; return ev; }
      if (hero.dead) { const s = sheet().flip ? -1 : 1; fall += 34 * kk * s; hero.y = clamp(hero.y + fall * kk / 60, -90, 1090); hero.spin += .11 * kk; return ev; }
      acc += kk * 2;
      while (acc >= 1) {
        acc--; px = S.x; py = S.y;
        let tap = pend; pend = false; if ((m === 'auto' || PILOT) && S.tick % 8 === 0) tap = S.plan();
        if (tap) { hero.tap = 1; if (m === 'you') { B.tap(sheet().music); puff(); } }
        const r = S.step(tap);
        if (S.tick % 4 === 0) { trail.unshift({ x: S.x, y: S.y, q: S.q }); if (trail.length > 70) trail.pop(); }
        if (r.pass) { ev.pass += r.pass; if (m === 'you') B.gap(); }
        if (S.world !== world) { world = S.world; seamAt = t; if (m === 'you') B.seam(); (window.requestIdleCallback || setTimeout)(() => ahead(pos())); }
        if (m === 'you' && sheet().beat && S.tick % BEAT === 0) B.clock();
        if (r.hit) { if (m === 'you') { ev.hit = true; acc = 0; break; } fresh(); break; }
      }
      const f = clamp(acc, 0, 1); hero.y = lerp(py, S.y, f); hero.vy = S.vy; hero.q = S.q;
      hero.a = toward(hero.a, clamp(S.vy / 1500, -.42, .6), .22, kk);
      return ev;
    },
    crash() {
      record(); hero.dead = true; fall = S.vy * .3 - (sheet().flip ? -260 : 260); crashedAt = performance.now();
      J.hit(.62, .3, 90); B.hit(); const D = need(pos()).dust;
      for (let i = 0; i < 26; i++) { const a = rand(0, TAU), v = rand(2, 9); fx.add({ x: X, y: hero.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .16, drag: .965, life: rand(.4, 1), size: rand(4, 11), spin: rand(-.2, .2), a, col: D[i % D.length] }); }
      dress();
      // the journey moves on: the next run opens in the next world
      if (!STAY) { trip.pos += world + 1; world = -1; }
      H.save('pb-flight', trip);
    },
    audio(on) { on ? B.start() : B.stop(); },
    mute(on) { B.S.mute(on); },
    draw,
    get debug() { return { world: at(Math.max(0, pos())).sheet.id, pos: trip.pos, j: world, x: S.x, y: S.y, tick: S.tick, score: S.score, hash: S.hash, seed: S.seed, taps: S.taps, X, W, built, gates: S.gates.map(q => ({ sx: q.x - S.x + X, gy: centre(q, S.tick), gap: q.gap })) }; },
  };
  function puff() { const D = need(pos()).dust; for (let i = 0; i < 4; i++) fx.add({ x: X - 22, y: hero.y + 8, vx: rand(-4, -1.5), vy: rand(-.6, 2) * (sheet().flip ? -1 : 1), drag: .93, life: rand(.2, .45), size: rand(3, 6), a: rand(0, 3), spin: .1, col: D[i % D.length] }); }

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
  let runPos = 0, worn = null, shownScore = -1, popAt = 0;
  function draw(m, score) {
    if (!w || !S) return;
    const live = world < 0 ? worldAt(S.x) : world, p0 = world < 0 ? runPos : (runPos = trip.pos);
    const f = clamp(acc, 0, 1), x = hero.dead || m === 'ready' ? S.x : lerp(px, S.x, f), cam = x - X, tick = S.tick + (m === 'ready' ? t * 120 : hero.dead ? 0 : f - 1);
    const pts = m === 'ready' ? Array.from({ length: 40 }, (_, i) => ({ sx: X - i * 10, y: S.y + Math.sin((t - i / 30) * 2.4) * 9, q: 60 })) : trail.map(p => ({ sx: p.x - cam, y: p.y, q: p.q }));
    const [ox, oy] = J.shake(16);
    g.save(); g.scale(k0, k0); g.translate(ox, oy);
    const cuts = [], seen = [];
    for (let j = worldAt(Math.max(0, cam - 40)); ; j++) {
      const a = j ? seamX(j - 1) - cam : -1e4, b = seamX(j) - cam; if (a > W + 60) break;
      const P = need(p0 + j), V = { W, X, t, cam: cam + 4000 - (j ? seamX(j - 1) : 0) + j * 137, beat: tick / BEAT, hero, trail: pts, gates: S.gates.filter(q => q.j === j).map(q => ({ sx: q.x - cam, gy: centre(q, tick), gap: q.gap, n: q.n, seed: q.seed, passed: q.passed })) };
      g.save();
      if (a > -120 || b < W + 60) { g.beginPath(); a > -120 ? edge(a) : (g.moveTo(-60, -60), g.lineTo(-60, 1060)); b < W + 60 ? edge(b, true) : (g.lineTo(W + 60, 1060), g.lineTo(W + 60, -60)); g.closePath(); g.clip(); }
      P.draw(g, V); if (b < W + 120) shadow(b); g.restore();
      seen.push([P, a, b]); if (a > -60) cuts.push([a, need(p0 + j - 1), P]);
    }
    for (const [a, A, B] of cuts) braid(a, A, B);
    fx.list.forEach(p => { g.save(); g.translate(p.x, p.y); g.rotate(p.a || 0); g.globalAlpha = 1 - p.age / p.life; g.fillStyle = p.col; g.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); g.restore(); });
    const P = need(p0 + live), up = light(P.ink);
    if (m === 'ready') { const c = g.createRadialGradient(W / 2, 730, 0, W / 2, 730, Math.min(W * .8, 440)); c.addColorStop(0, up ? 'rgba(10,9,16,.66)' : 'rgba(255,252,244,.86)'); c.addColorStop(.55, up ? 'rgba(10,9,16,.4)' : 'rgba(255,252,244,.6)'); c.addColorStop(1, up ? 'rgba(10,9,16,0)' : 'rgba(255,252,244,0)'); g.fillStyle = c; g.fillRect(0, 0, W, 1000); }
    // the world's name, once, as you enter
    const since = m === 'ready' ? 1 : seamAt >= 0 && !hero.dead ? t - seamAt : 9, al = m === 'ready' ? 1 : clamp(since * 2, 0, 1) * clamp(3.2 - since, 0, 1);
    if (al > 0 && m !== 'dead') { g.globalAlpha = al; g.font = `600 ${Math.max(30, 15 / k0)}px "General Sans", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = up ? 'rgba(10,9,16,.55)' : 'rgba(255,252,244,.9)'; const s = at(p0 + live).sheet.name; g.strokeText(s, W / 2, 925); g.fillStyle = P.ink; g.fillText(s, W / 2, 925); g.globalAlpha = 1; }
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
    g.strokeStyle = '#ff00d4'; g.lineWidth = 2; for (const q of S.gates) { const y = centre(q, tick), sx = q.x - cam; g.strokeRect(sx - HW, -5, HW * 2, y - q.gap / 2 + 5); g.strokeRect(sx - HW, y + q.gap / 2, HW * 2, 1000); } g.beginPath(); g.arc(X, hero.y, R, 0, TAU); g.stroke();
    const L = H.load(LOG, []), sum = f => L.reduce((a, r) => a + f(r), 0), seams = sum(r => r.s), atSeam = sum(r => r.at !== 'gate'), other = L.length - atSeam, gaps = sum(r => r.g) - seams, pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '–';
    g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(16, 90, 420, 132); g.fillStyle = '#fff'; g.font = '500 22px ui-monospace, Menlo, monospace'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    [`runs ${L.length}   seams crossed ${seams}`, `ends at a seam or the gap after  ${pc(atSeam, seams + atSeam)}`, `ends at any other gap           ${pc(other, gaps + other)}`, 'pass: the first is no higher'].forEach((s, i) => g.fillText(s, 28, 122 + i * 28));
  }
  return W0;
}
