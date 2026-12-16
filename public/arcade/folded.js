// Folded (sketch): a paper plane folded from a page of his writing, flying a papercraft diorama. The ground row
// spells his name and the hanging row spells his newest headline, cut from the site's own letter outlines (GLYPHS,
// the Now page's font) with paper thickness and cast shadows. The drawn letter is the hit shape. A tap is an
// updraft; the plane pitches on a spring; letters it grazes wobble; a crash crumples it into a ball.
import { TAU, clamp, lerp, rand, spring, toward, rng, hex, mix, rgba, juice, particles, sound, scorer } from './kit.js';

const PAPERS = ['#c6f1dd', '#e4d6ff', '#ffe27a', '#c4e4ff', '#ffc8e6'].map(hex);   // Sherbet card stock
const NAME = 'patrickbranigan';

export default function create(host) {
  const g = host.ctx, hc = document.createElement('canvas').getContext('2d');
  let w = 0, h = 0, u = 1, X = 0, FLOOR = 0;
  const J = juice(host.reduced), fx = particles(), hud = scorer();
  const titles = (host.writing || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(e => (e.title || '').toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean);
  const HEAD = titles.join('') || 'thinkingbuiltplaying';

  /* letters: the site's quadratic outlines (units of 1000, y up is negative), the heavier master */
  const cache = {};
  function letter(ch) {
    if (cache[ch]) return cache[ch];
    const G = host.glyphs && host.glyphs.g[ch]; if (!G) return null;
    const C = G.h || G.c; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    C.forEach(c => { for (let i = 0; i < c.length; i += 2) { x0 = Math.min(x0, c[i]); x1 = Math.max(x1, c[i]); y0 = Math.min(y0, c[i + 1]); y1 = Math.max(y1, c[i + 1]); } });
    return (cache[ch] = { C, x0, x1, y0, y1, W: x1 - x0, H: y1 - y0 });
  }
  // a Path2D of the letter scaled by s, centred on x = 0, its top at `top`
  function letterPath(L, s, top) {
    const p = new Path2D(), cx = (L.x0 + L.x1) / 2;
    L.C.forEach(c => { p.moveTo((c[0] - cx) * s, top + (c[1] - L.y0) * s); for (let i = 2; i < c.length; i += 4) p.quadraticCurveTo((c[i] - cx) * s, top + (c[i + 1] - L.y0) * s, (c[i + 2] - cx) * s, top + (c[i + 3] - L.y0) * s); p.closePath(); });
    return p;
  }

  /* sound: paper */
  const S = sound((ctx, out, S) => ({}));
  const sfx = {
    flap() { if (!S.on) return; S.hiss({ type: 'bandpass', f: 500, f1: 1800, q: 1.2, a: .02, d: .16, g: .22 }); },
    gap(n) { if (!S.on) return; const f = [523.25, 587.33, 659.25, 783.99, 880][n % 5]; S.tone({ type: 'triangle', f, a: .002, d: .18, g: .16 }); S.tone({ type: 'sine', f: f * 3, a: .001, d: .06, g: .05 }); },
    graze() { if (!S.on) return; S.hiss({ type: 'bandpass', f: 2600, q: 3, a: .005, d: .09, g: .14 }); S.tone({ type: 'triangle', f: 196, f1: 180, d: .25, g: .08 }); },
    hit() { if (!S.on) return; const t = S.now(); for (let i = 0; i < 9; i++) S.hiss({ type: 'bandpass', f: rand(1200, 5000), q: 2, a: .002, d: rand(.03, .08), g: rand(.15, .35), at: t + i * rand(.02, .05) }); S.tone({ f: 120, f1: 60, d: .2, g: .3 }); },
    land() { if (!S.on) return; S.hiss({ type: 'lowpass', f: 900, a: .002, d: .08, g: .25 }); },
  };

  /* the field */
  const GAP = () => h * (made < 12 ? .36 : .33), SP = () => Math.max(270, w * .36), MAXW = () => clamp(w * .26, 84 * u, 230 * u);
  let gates = [], made = 0, passed = 0, speed = 1, dist = 0, t = 0;
  function piece(ch, edge, down, col) {
    const L = letter(ch); if (!L) return null;
    const span = down ? FLOOR - edge : edge, s = Math.min(span * .9 / L.H, MAXW() / L.W, 1.1 * u), lh = L.H * s, hw = L.W * s / 2;
    // the letter stands on a stack of paper (ground row) or hangs from a paper strip (hanging row)
    const top = down ? edge : edge - lh, p = letterPath(L, s, top), post = new Path2D(), pw = Math.max(16 * u, hw * .5);
    if (down) post.rect(-pw / 2, edge + lh - 2 * u, pw, FLOOR - edge - lh + 2 * u); else post.rect(-pw / 2, -10, pw, top + 10 + 2 * u);
    const hit = new Path2D(); hit.addPath(p); hit.addPath(post);
    return { ch, p, post, hit, hw: Math.max(hw, pw / 2), anchor: down ? FLOOR : 0, col, wob: { x: 0, v: 0 } };
  }
  function addGate(x) {
    const n = made++, gap = GAP(), gy = h * (.3 + Math.random() * .36);
    const bot = piece(NAME[n % NAME.length], gy + gap / 2, true, PAPERS[n % 5]), top = piece(HEAD[n % HEAD.length], gy - gap / 2, false, PAPERS[(n + 2) % 5]);
    gates.push({ x, gy, gap, bot, top, passed: false });
  }

  /* the plane */
  const LEN = () => 76 * u;
  const hero = { y: 0, vy: 0, pitch: { x: 0, v: 0 }, flex: { x: 0, v: 0 }, dead: false, crumple: 0, spin: 0, hx: 0, ball: [], grazed: 0 };
  function planePts() {
    const l = LEN(), a = hero.pitch.x, c = Math.cos(a), sn = Math.sin(a), P = [[l * .55, 0], [-l * .45, -l * .28], [-l * .45, l * .16], [-l * .1, l * .06], [l * .1, -l * .06]];
    return P.map(([x, y]) => [X + hero.hx + x * c - y * sn, hero.y + x * sn + y * c]);
  }

  /* the diorama behind: torn paper ridges and far letters */
  let ridges = [], far = [];
  function scenery() {
    ridges = [0, 1, 2].map(i => { const r = rng(i * 77 + 5), pts = []; for (let x = 0; x <= 2400; x += 24) pts.push(r()); return { i, pts, p: .1 + i * .14, base: h * (.62 + i * .1), amp: h * (.12 - i * .025), col: mix(PAPERS[(i + 1) % 5], [250, 238, 236], .62 - i * .1) }; });
    far = Array.from({ length: 14 }, (_, i) => ({ ch: (HEAD + NAME)[i * 3 % (HEAD.length + NAME.length)], x: Math.random() * 2400, y: h * (.15 + Math.random() * .45), s: rand(.06, .14) * u, a: rand(-.3, .3) }));
  }

  let crashed = 0, minD = 1e9;
  const W = {
    overAfter: 1100,
    ui: { ink: '#3a1d2c', over: 'rgba(255,246,236,.72)', btn: '#4b0b34', btnInk: '#ffeaf6', btn2: 'rgba(75,11,52,.12)' },
    get muted() { return S.muted; },
    size(a, b) { w = a; h = b; u = Math.max(1, h / 900); X = w * .26; FLOOR = h * .93; scenery(); },
    reset(lead) {
      gates = []; made = 0; passed = 0; speed = 1;
      Object.assign(hero, { y: h * .46, vy: 0, dead: false, crumple: 0, spin: 0, hx: 0, grazed: 0 }); hero.pitch.x = hero.pitch.v = hero.flex.x = hero.flex.v = 0;
      const x0 = lead ? w + 120 * u : w * .72; for (let i = 0; i < 4; i++) addGate(x0 + i * SP());
      fx.clear(); J.reset();
    },
    flap(auto) {
      if (hero.dead) return;
      hero.vy = Math.min(hero.vy * .3, 0) - h * .0088; hero.flex.v -= .25; hero.pitch.v -= .03;
      for (let i = 0; i < 3; i++) fx.add({ kind: 'air', x: X - LEN() * .4, y: hero.y + LEN() * .15, vx: rand(-2.5, -1) * u, vy: rand(.5, 1.5) * u, drag: .92, life: rand(.25, .4), size: rand(4, 8) * u });
      if (!auto) sfx.flap();
    },
    auto() {
      if (hero.dead) return false;
      const nx = gates.find(gt => gt.x + gt.bot.hw > X - LEN() * .5);
      return hero.y > (nx ? nx.gy + nx.gap * .1 : h * .5) && hero.vy > -.6 * u;
    },
    step(k, m) {
      const ev = { pass: 0, hit: false }, kk = J.tick(k); t += kk / 60;
      if (!w) return ev;
      spring(hero.flex, 0, .12, .8, kk);
      if (m === 'ready') { hero.y = toward(hero.y, h * .46 + Math.sin(t * 1.6) * 8 * u, .06, k); spring(hero.pitch, Math.cos(t * 1.6) * .08, .05, .85, k); fx.step(k); return ev; }
      speed = hero.dead ? toward(speed, 0, .04, kk) : 1;
      const sp = w * .0042 * speed * kk;
      const n = Math.max(1, Math.ceil(kk / .5)), dt = kk / n;
      for (let i = 0; i < n; i++) {
        hero.vy += h * (hero.dead ? .00055 : .00046) * dt; hero.vy *= Math.pow(.992, dt); hero.y += hero.vy * dt;
        if (hero.dead) { hero.hx -= 1.2 * u * speed * dt; if (hero.y > FLOOR - 16 * u) { hero.y = FLOOR - 16 * u; if (hero.vy > 2 * u) sfx.land(); hero.vy = hero.vy > 2 * u ? -hero.vy * .35 : 0; } }
      }
      if (!hero.dead) spring(hero.pitch, clamp(Math.atan2(hero.vy, 7 * u) * .8, -.55, .7), .06, .82, kk); else { hero.spin += .08 * kk * speed; hero.crumple = Math.min(1, hero.crumple + kk / 12); }
      dist += sp;
      gates.forEach(gt => { gt.x -= sp; [gt.bot, gt.top].forEach(pc => pc && spring(pc.wob, 0, .05, .9, kk)); });
      if (gates[0] && gates[0].x < -MAXW()) { const l = gates[gates.length - 1]; gates.shift(); addGate(l.x + SP()); }
      if (!hero.dead) {
        const P = planePts(), near = [];
        gates.forEach(gt => {
          const close = Math.abs(gt.x - X) < Math.max(gt.bot.hw, gt.top ? gt.top.hw : 0) + LEN();
          if (close && m === 'you') {
            for (const [px, py] of P) {
              if (hc.isPointInPath(gt.bot.hit, px - gt.x, py, 'nonzero')) { ev.hit = true; gt.bot.wob.v += .02; break; }
              if (gt.top && hc.isPointInPath(gt.top.hit, px - gt.x, py, 'nonzero')) { ev.hit = true; gt.top.wob.v -= .02; break; }
            }
            // a graze: the plane passes within a few px of a letter's edge
            if (!ev.hit) { const d = Math.min(hero.y - (gt.gy - gt.gap / 2), gt.gy + gt.gap / 2 - hero.y); if (d < 16 * u && Math.abs(gt.x - X) < gt.bot.hw && performance.now() - hero.grazed > 300) { hero.grazed = performance.now(); (hero.y < gt.gy ? gt.top : gt.bot).wob.v += (hero.y < gt.gy ? -1 : 1) * .012; sfx.graze(); } }
          }
          if (!gt.passed && gt.x + gt.bot.hw < X - LEN() * .5) { gt.passed = true; ev.pass++; passed++; if (m !== 'auto') sfx.gap(passed - 1); }
        });
        if (hero.y > FLOOR - 4 * u || hero.y < 4 * u) { if (m === 'you') ev.hit = true; else { hero.y = clamp(hero.y, 10 * u, FLOOR - 10 * u); hero.vy = 0; } }
      }
      fx.step(kk);
      return ev;
    },
    crash() {
      hero.dead = true; crashed = performance.now(); hero.vy = Math.min(hero.vy, 0) * .3 - 1.5 * u;
      const r = rng(Math.random() * 1e6 | 0); hero.ball = Array.from({ length: 11 }, (_, i) => [i / 11 * TAU + (r() - .5) * .4, 14 * u * (.75 + r() * .45)]);
      gates.forEach(gt => { if (Math.abs(gt.x - X) < 200 * u) { gt.bot.wob.v += .05; if (gt.top) gt.top.wob.v -= .05; } });
      J.hit(.6, .35, 100, '255,250,240');
      for (let i = 0; i < 14; i++) fx.add({ kind: 'scrap', x: X, y: hero.y, vx: rand(-3, 3) * u, vy: rand(-4, 1) * u, g: .14 * u, drag: .96, life: rand(.5, 1.1), size: rand(3, 6) * u, spin: rand(-.3, .3) });
      sfx.hit();
    },
    audio(on) { if (on) S.start(); else S.stop(); },
    mute(on) { S.mute(on); },
    draw(m, score) { draw(m, score); },
    get debug() { return { y: hero.y, vy: hero.vy, X, head: HEAD.slice(0, 20), gates: gates.map(gt => ({ x: gt.x, gy: gt.gy, gap: gt.gap, bot: gt.bot.ch, top: gt.top && gt.top.ch })) }; },
  };

  function draw(m, score) {
    if (!w) return;
    const [sx, sy] = J.shake(12 * u);
    g.save(); g.translate(sx, sy);
    // the back wall: warm paper with a soft light from the top left
    const bg = g.createLinearGradient(0, 0, w * .3, h); bg.addColorStop(0, '#fff6ec'); bg.addColorStop(1, '#f6dfe6');
    g.fillStyle = bg; g.fillRect(-20, -20, w + 40, h + 40);
    // far letters, small and pale, pinned to the wall
    far.forEach(f => {
      const L = letter(f.ch); if (!L) return; const x = ((f.x - dist * .06) % 2400 + 2400) % 2400 - 200; if (x < -200 || x > w + 200) return;
      g.save(); g.translate(x, f.y); g.rotate(f.a); g.fillStyle = 'rgba(75,11,52,.06)'; g.fill(letterPath(L, f.s, 0)); g.restore();
    });
    // torn paper ridges, each casting a shadow on the one behind
    ridges.forEach(R => {
      const off = dist * R.p, path = new Path2D(); path.moveTo(-20, h + 20);
      for (let x = -20; x <= w + 40; x += 8) { const q = (x + off) / 24, i0 = Math.floor(q), f = q - i0, a = R.pts[((i0 % R.pts.length) + R.pts.length) % R.pts.length], b = R.pts[(((i0 + 1) % R.pts.length) + R.pts.length) % R.pts.length]; path.lineTo(x, R.base - R.amp * (.5 + .5 * Math.sin((x + off) / (140 + R.i * 50))) - (a + (b - a) * f) * 6 * u); }
      path.lineTo(w + 40, h + 20); path.closePath();
      g.save(); g.translate(5 * u, -4 * u); g.fillStyle = 'rgba(75,11,52,.08)'; g.fill(path); g.restore();
      g.fillStyle = rgba(R.col); g.fill(path);
    });
    // the desk
    g.fillStyle = '#e9cdd8'; g.fillRect(-20, FLOOR, w + 40, h - FLOOR + 20); g.fillStyle = 'rgba(75,11,52,.1)'; g.fillRect(-20, FLOOR, w + 40, 3 * u);
    gates.forEach(gt => { if (gt.x > -MAXW() && gt.x < w + MAXW()) { drawPiece(gt.bot, gt.x, true); if (gt.top) drawPiece(gt.top, gt.x, false); } });
    // air puffs and paper scraps
    fx.list.forEach(p => {
      const a = 1 - p.age / p.life;
      if (p.kind === 'air') { g.strokeStyle = `rgba(75,11,52,${a * .25})`; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(p.x, p.y, p.size * (1.5 - a * .5), -.6, .6); g.stroke(); }
      else { g.save(); g.translate(p.x, p.y); g.rotate(p.a || 0); g.fillStyle = `rgba(255,252,246,${a})`; g.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * .66); g.restore(); }
    });
    drawPlane();
    g.restore();
    J.drawFlash(g, w, h);
    const fade = m === 'dead' ? 1 - clamp((performance.now() - crashed - 800) / 300, 0, 1) : 1;
    hud.draw(g, w, h, m, score, { font: '500 {px}px Fraunces, Georgia, serif', ink: '#4b0b34', shade: 'rgba(75,11,52,.12)', alpha: fade, label: '500 {px}px "General Sans", system-ui, sans-serif' });
  }
  function drawPiece(pc, x, down) {
    g.save(); g.translate(x, pc.anchor); g.rotate(pc.wob.x); g.translate(0, -pc.anchor);
    // the shadow on the wall, then the paper's thickness, then the face
    g.save(); g.translate(12 * u, 8 * u); g.fillStyle = 'rgba(75,11,52,.13)'; g.fill(pc.post); g.fill(pc.p); g.restore();
    const side = rgba(mix(pc.col, [75, 11, 52], .45));
    g.fillStyle = side; for (let i = 3; i >= 1; i--) { g.save(); g.translate(i * 1.5 * u, i * 1.5 * u); g.fill(pc.p); g.fill(pc.post); g.restore(); }
    g.fillStyle = '#fbf3ea'; g.fill(pc.post); g.fillStyle = 'rgba(75,11,52,.08)'; g.fill(pc.post);
    g.fillStyle = rgba(mix(pc.col, [75, 11, 52], .1)); g.fill(pc.p);
    const sh = g.createLinearGradient(-pc.hw, 0, pc.hw, 0); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fill(pc.p);
    g.restore();
  }
  function drawPlane() {
    const l = LEN(), x = X + hero.hx, y = hero.y;
    g.save(); g.translate(x, y);
    // its shadow on the wall
    g.save(); g.translate(14 * u, 12 * u); g.rotate(hero.pitch.x); g.fillStyle = 'rgba(75,11,52,.16)';
    if (hero.crumple < 1) { g.beginPath(); g.moveTo(l * .55, 0); g.lineTo(-l * .45, -l * .28); g.lineTo(-l * .45, l * .16); g.fill(); }
    g.restore();
    if (hero.crumple > 0) {
      // the crumpled ball: jagged, with fold lines
      g.rotate(hero.spin); const c = hero.crumple, R = l * .55 * (1 - c) + 1;
      g.fillStyle = '#fbf6ee'; g.strokeStyle = 'rgba(75,11,52,.35)'; g.lineWidth = 1 * u; g.beginPath();
      hero.ball.forEach(([a, r], i) => { const rr = lerp(R, r, c); i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); hero.ball.forEach(([a, r], i) => { if (i % 3 === 0) { g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * c * .8, Math.sin(a) * r * c * .8); } }); g.stroke();
      g.restore(); return;
    }
    g.rotate(hero.pitch.x);
    const fl = hero.flex.x;
    // far wing (under, shaded), the body fold, the near wing with lines of writing
    g.fillStyle = '#d9c6c4'; g.beginPath(); g.moveTo(l * .55, 0); g.lineTo(-l * .45, l * (.16 + fl * .05)); g.lineTo(-l * .1, l * .06); g.fill();
    g.fillStyle = '#a88f94'; g.beginPath(); g.moveTo(l * .55, 0); g.lineTo(-l * .1, l * .06); g.lineTo(-l * .36, l * .2); g.fill();
    const near = new Path2D(); near.moveTo(l * .55, 0); near.lineTo(-l * .45, -l * (.28 - fl * .12)); near.lineTo(-l * .1, l * .03); near.closePath();
    g.fillStyle = '#fffaf2'; g.fill(near);
    g.save(); g.clip(near); g.strokeStyle = 'rgba(75,11,52,.22)'; g.lineWidth = .8 * u;
    for (let i = 0; i < 7; i++) { const yy = -l * .24 + i * l * .04; g.beginPath(); g.moveTo(-l * .45, yy); g.lineTo(l * (.1 + (i * 37 % 5) * .05), yy + l * .02); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(75,11,52,.7)'; g.lineWidth = 1.6 * u; g.lineJoin = 'round'; g.stroke(near);
    g.restore();
  }
  return W;
}
