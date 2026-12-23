// Loom. Law: everything is woven. The horizontal threads part around the hero, a moth folded from cloth, and lean toward
// the lamps, which pull the moth in (sim.js, play: 'lamp'). Gold is only ever light: the lamps, the knots and the moth.
import { h01, rep, tile, fill, walls, rr, disc, poly, trail, hero, rad, hex, rgba, clamp, round } from '../paint.js';
const PAL = [
  { bg: '#efe0bd', far: '#e0c594', a: '#b5382a', b: '#24365f', c: '#d9783a', d: '#2f7263', sun: '#dd8445', bar: '#c9a56c', rod: '#2b1a17', ink: '#2b1a17', thread: 'rgba(110,62,34,.38)', hi: 'rgba(255,252,238,.55)', open: '#fffaf0', wing: ['#b5382a', '#f3e6c6', '#dc9a28'] },
  { bg: '#1f2a4a', far: '#2f3f6d', a: '#e2623e', b: '#f0dcae', c: '#8fb3c9', d: '#3f7f77', sun: '#cfc3a4', bar: '#4c62a0', rod: '#f7ecd2', ink: '#f7ecd2', thread: 'rgba(8,12,30,.5)', hi: 'rgba(196,208,255,.2)', open: '#5a6fae', wing: ['#e2623e', '#f7ecd2', '#e9ab3a'] },
  { bg: '#dccbd3', far: '#cdb2c2', a: '#5f2348', b: '#2c5a5a', c: '#e07a4a', d: '#8c3f5e', sun: '#e58a5c', bar: '#b48ba4', rod: '#2c1526', ink: '#2c1526', thread: 'rgba(90,34,66,.32)', hi: 'rgba(255,248,252,.6)', open: '#fff7fb', wing: ['#2c5a5a', '#f3e2ea', '#e07a4a'] },
];
export default function make({ px }, v) {
  const P = PAL[v % 3], body = v % 3 === 1 ? '#141b34' : P.ink, open = hex(P.open);
  // plain weave: over one, under one
  const weave = tile(8, 8, px, c => { c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(0, 0, 4, 4); c.fillRect(4, 4, 4, 4); c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(4, 0, 4, 1.4); c.fillRect(0, 4, 4, 1.4); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 3.2, 4, .8); c.fillRect(4, 7.2, 4, .8); });
  // the bands: stepped lozenges between plain stripes, three colourways, each finished with a pale selvedge
  const pale = v % 3 === 1 ? P.b : '#fbf1d8';
  const bands = [[P.a, pale, P.c], [v % 3 === 1 ? '#3a4f94' : P.b, P.c, pale], [P.d, pale, P.a]].map(([base, m1, m2]) => tile(88, 176, px, c => {
    c.fillStyle = base; c.fillRect(0, 0, 88, 176);
    for (let i = 0; i < 9; i++) { const w = 8 + (i < 5 ? i : 8 - i) * 14; c.fillStyle = m1; c.fillRect(44 - w / 2, 22 + i * 9, w, 9); if (w > 26) { c.fillStyle = m2; c.fillRect(44 - (w - 24) / 2, 22 + i * 9, w - 24, 9); } }
    [[4, body], [11, m1], [18, m2]].forEach(([y, s]) => { c.fillStyle = s; c.fillRect(0, y - 4, 88, 5); c.fillRect(0, 124 - y, 88, 5); });
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? m1 : m2; c.fillRect(6 + i * 13, 130, 9, 20); c.fillRect(12 + i * 13, 150, 9, 20); }
    c.fillStyle = pale; c.fillRect(0, 0, 6, 176); c.fillRect(82, 0, 6, 176); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(6, 0, 2, 176); c.fillRect(80, 0, 2, 176);
    c.fillStyle = fill(c, weave); c.fillRect(0, 0, 88, 176);
  }));
  // a hanging: cloth on a rod, the rod flush with the lip. Answers where it tears, which is along its stripes
  function wall(c, gt, L) {
    const T = bands[gt.n % 3], cuts = [0], rod = P.rod, core = v % 3 === 1 ? '#141b34' : pale;
    for (let y = 14; y < L; y += 176) { c.drawImage(T, -44, y, 88, 176); cuts.push(y + 126, y + 176); }
    c.fillStyle = rod; rr(c, -54, 0, 108, 17, 8); c.fill(); c.fillStyle = core; c.fillRect(-44, 4, 88, 3.4);
    for (const x of [-54, 54]) { disc(c, x, 8.5, 11); c.fillStyle = P.a; c.fill(); c.strokeStyle = rod; c.lineWidth = 3; c.stroke(); }
    return cuts;
  }
  const halo = v % 3 === 1 ? '#141b34' : '#fffaf0';
  return {
    ink: P.ink, shade: v === 1 ? 'rgba(10,14,30,.5)' : 'rgba(255,246,224,.7)', dust: [P.a, P.c, v % 3 === 1 ? P.b : P.d], halo, piece: '#ffc93c', flare: '#ffd76a', rush: v % 3 === 1 ? '#f7ecd2' : '#fffaf0', strand: P.a, cord: P.a, crisp: true, fray: true, wall,
    hoop: [[15, halo], [9, P.ink], [3, halo]],
    // the window is a sun coming off the loom: a stepped ray woven for each knot, lit from behind once the circle closes
    rim(c, V, r, n, turn) {
      if (n >= 40) { c.fillStyle = rad(c, 0, 0, r + 96, [0, 'rgba(255,206,96,0)'], [r / (r + 96) - .001, 'rgba(255,206,96,0)'], [r / (r + 96), 'rgba(255,206,96,.95)'], [1, 'rgba(255,190,80,0)']); disc(c, 0, 0, r + 96); c.fill(); }
      round(c, r, n, turn, (i, on, w, big) => {
        if (!on) { c.fillStyle = halo; c.fillRect(-5, -20, 10, 10); c.fillStyle = P.ink; c.fillRect(-2.5, -17.5, 5, 5); return; }
        const m = big ? 5 : 3; for (const [e, col] of [[3, halo], [0, big ? P.a : [P.d, P.c, P.a][i % 3]]]) { c.fillStyle = col; for (let q = 0; q < m; q++) c.fillRect(-(m - q) * 3.6 - e, -13 - q * 7 - e, (m - q) * 7.2 + e * 2, 7.4 + e * 2); }
        c.fillStyle = n >= 40 ? '#ffc93c' : halo; c.fillRect(-3, -13, 6, 7);
      });
    },
    // a gold knot: a stepped diamond, like everything else on this cloth
    bit(c, r, big) { const q = r / 3; for (const [e, col] of [[r * .44, '#fff6da'], [r * .24, '#3a1a10'], [0, big ? '#ffb01f' : '#ffc93c']]) { c.fillStyle = col; for (let i = -3; i <= 3; i++) { const ww = (3.5 - Math.abs(i)) * q * 1.04 + e; c.fillRect(-ww, (i - .5) * q * 1.06 - e * .8, ww * 2, q * 1.06 + e * 1.6); } } c.fillStyle = '#fff6da'; for (const x of big ? [-1.9, 0, 1.9] : [0]) c.fillRect((x - .55) * q, -q * .55, q * 1.1, q * 1.1); },
    draw(c, V) {
      const { W, cam, t, X } = V;
      c.fillStyle = P.bg; c.fillRect(0, 0, W, 1000);
      // a big stepped sun, then two ranges of stepped hills
      c.fillStyle = P.sun; const sx = W * .66 - (cam * .04) % 300, st = 26;
      for (let i = -6; i <= 6; i++) { const ww = Math.round(Math.sqrt(49 - i * i) * 1.02) * st; c.fillRect(sx - ww, 330 + i * st, ww * 2, st + .6); }
      c.fillStyle = P.bg; for (let i = 0; i < 4; i++) c.fillRect(sx - 220, 380 + i * 40, 440, 6 + i * 4);
      for (const [par, per, base, amp, s1, s2] of [[.12, 54, 620, 210, P.far, P.bar], [.28, 62, 780, 200, P.d, v % 3 === 1 ? '#5fa596' : P.b]]) rep(cam * par, per, W, (x, n) => {
        const q = Math.abs(((n % 14) + 14) % 14 - 7) / 7, top = base - amp * Math.round(q * 7) / 7 + (h01(Math.floor(n / 14), 3) - .5) * 90;
        c.fillStyle = s1; c.fillRect(x, top, per + .8, 1000 - top); c.fillStyle = s2; c.fillRect(x, top, per + .8, 9); c.fillRect(x, top + 64, per + .8, 5); c.fillRect(x, top + 150, per + .8, 3);
        c.fillStyle = P.bg; c.globalAlpha = .42; n % 2 ? c.fillRect(x + per / 2 - 8, top + 34, 16, 16) : c.fillRect(x + per / 2 - 5, top + 104, 10, 10); c.globalAlpha = 1;
      });
      // stepped birds, a flock at a time, crossing the plain cloth above
      rep(cam * .08 - t * 5, 340, W, (x, n) => { const m = Math.floor(h01(n, 21) * 3), y0 = 90 + h01(n, 22) * 190; for (let i = 0; i <= m + 1; i++) { const bx = x + i * 62 - (i & 1) * 12, y = y0 + (i & 1) * 46 + i * 9, f = Math.sin(t * 3 + i * 2 + n) > 0 ? 1 : -1; c.fillStyle = i % 3 === 1 ? P.d : P.a; for (let k = 0; k < 4; k++) { c.fillRect(bx + 4 + k * 8, y - f * k * 6, 8.4, 7); c.fillRect(bx - 4 - k * 8, y - f * k * 6, 8.4, 7); } c.fillRect(bx - 4, y, 16, 9); } });
      c.save(); c.translate(-(cam * .28 % 8), 0); c.fillStyle = fill(c, weave); c.fillRect(0, 0, W + 8, 1000); c.restore();
      // the weft parts around the moth: light comes through the opening, and the upright warp shows inside it
      const hy = V.hero.y, C = 50 + V.hero.tap * 40;
      c.fillStyle = rad(c, X, hy, 190, [0, rgba(open, .95)], [.4, rgba(open, .55)], [1, rgba(open, 0)]); c.save(); c.translate(0, hy); c.scale(1, .62 + V.hero.tap * .2); c.translate(0, -hy); c.fillRect(X - 200, hy - 200, 400, 400); c.restore();
      c.strokeStyle = P.thread; c.lineWidth = 1.8; c.beginPath(); for (let d = -150; d <= 150; d += 10) { const hh = (C + 8) * Math.exp(-d * d / 13000); c.moveTo(X + d, hy - hh); c.lineTo(X + d, hy + hh); } c.stroke();
      const lamps = V.gates.map(gt => gt.lamp).filter(l => l && l.sx > -240 && l.sx < W + 240), pull = lamps.map(() => []);
      const xs = [], ex = []; for (let x = -10; x < W + 50; x += Math.abs(x + 12 - X) < 270 ? 18 : lamps.some(l => Math.abs(x + 12 - l.sx) < 190) ? 26 : 46) { xs.push(x); const d = x - X; ex.push(Math.abs(d) < 330 ? C * Math.exp(-d * d / 13000) : 0); lamps.forEach((l, i) => pull[i].push(Math.exp(-((x - l.sx) ** 2) / 8000))); }
      c.beginPath();
      for (let y = 11; y < 1000; y += 22) {
        const dy = y - hy, near = dy * dy < 160000 ? Math.exp(-dy * dy / 21000) * dy / Math.sqrt(dy * dy + 190) : 0, ph = t * 1.1 + y, lean = lamps.map(l => (l.y - y) * .62 * Math.exp(-((l.y - y) ** 2) / 8000));
        for (let i = 0; i < xs.length; i++) { let yy = y + near * ex[i] + Math.sin(xs[i] * .011 + ph) * 2.6; for (let k = 0; k < lean.length; k++) yy += lean[k] * pull[k][i]; i ? c.lineTo(xs[i], yy) : c.moveTo(xs[i], yy); }
      }
      c.lineWidth = 3; c.stroke(); c.translate(0, 2.8); c.strokeStyle = P.hi; c.lineWidth = 1.7; c.stroke(); c.translate(0, -2.8);
      // the lamps: paper lanterns lit from inside, with a pool of light as wide as their pull and stitches running in to them
      for (const gt of V.gates) {
        const l = gt.lamp; if (!l || l.sx < -240 || l.sx > W + 240) continue; const sw = Math.sin(t * 1.7 + gt.n) * .07, near = clamp(1 - Math.hypot(l.sx - X, l.y - hy) / 300, 0, 1), z = 1.06 + near * .16;
        c.fillStyle = rad(c, l.sx, l.y, 205, [0, `rgba(255,224,130,${.92 + near * .08})`], [.26, `rgba(255,206,96,${.62 + near * .2})`], [.6, `rgba(255,190,80,${.2 + near * .15})`], [1, 'rgba(255,190,80,0)']); c.fillRect(l.sx - 205, l.y - 205, 410, 410);
        c.strokeStyle = '#fff3c4'; c.lineWidth = 4.5; c.lineCap = 'butt'; c.setLineDash([13, 9]); for (let i = 0; i < 3; i++) { const q = 1 - (t * .5 + i / 3 + gt.n * .3) % 1, d = 40 + 145 * q; c.globalAlpha = Math.min(1, (1 - q) * 2.4); poly(c, [[l.sx, l.y - d], [l.sx + d, l.y], [l.sx, l.y + d], [l.sx - d, l.y]]); c.stroke(); } c.globalAlpha = 1; c.setLineDash([]);
        c.strokeStyle = P.rod; c.lineWidth = 3; c.beginPath(); c.moveTo(l.sx, -10); c.lineTo(l.sx, l.y - 38); c.stroke();
        c.save(); c.translate(l.sx, l.y); c.rotate(sw); c.scale(z, z); const rows = [20, 30, 36, 38, 36, 30, 20];
        c.fillStyle = '#3a1a10'; rows.forEach((ww, i) => c.fillRect(-ww - 4, i * 9 - 35.5, ww * 2 + 8, 17)); c.fillRect(-13, -41, 26, 10); c.fillRect(-13, 34, 26, 8);
        rows.forEach((ww, i) => { c.fillStyle = ['#f3a02c', '#ffc34a', '#ffdf85', '#fff8dc'][3 - Math.abs(i - 3)]; c.fillRect(-ww, i * 9 - 31.5, ww * 2, 9.4); });
        c.fillStyle = 'rgba(170,70,14,.42)'; rows.forEach((ww, i) => { for (const q of [-.62, 0, .62]) c.fillRect(q * ww - 1.4, i * 9 - 31.5, 2.8, 9.4); });
        c.fillStyle = P.a; for (let i = -1; i <= 1; i++) c.fillRect(i * 7 - 2, 42, 4, 20 - Math.abs(i) * 6); c.restore();
      }
      walls(c, V, (gt, L) => { c.fillStyle = 'rgba(20,8,4,.24)'; c.fillRect(-30, 14, 90, L); wall(c, gt, L); });
      // the loose thread behind the moth
      c.strokeStyle = P.a; c.lineWidth = 4.5; c.lineCap = c.lineJoin = 'round'; trail(c, V.tail ? { t, trail: V.trail.filter(p => p.sx < X - V.tail) } : V, V.tail ? 0 : 14, 7); c.stroke();
      hero(c, V, () => {
        const [w1, w2, w3] = P.wing, lift = V.hero.dead ? .45 : 1 - 1.62 * V.hero.tap + Math.sin(t * 8) * .1, up = Math.abs(lift) < .34 ? (lift < 0 ? -.34 : .34) : lift; c.lineJoin = 'round';
        // a pair of wings, each folded once: the fold is a second tone, the hem a run of stitches
        const wings = (k, dx) => {
          c.save(); c.translate(dx, -4); c.scale(k, k * up);
          const pane = (pts, col, half) => { poly(c, pts); c.fillStyle = col; c.fill(); poly(c, half); c.fillStyle = 'rgba(30,8,20,.15)'; c.fill(); poly(c, pts); c.strokeStyle = body; c.lineWidth = 3.2; c.stroke(); };
          pane([[2, 0], [-34, -50], [-70, -38], [-66, -6], [-24, 6]], w3, [[2, 0], [-70, -38], [-66, -6], [-24, 6]]);
          pane([[16, 0], [24, -48], [8, -78], [-44, -68], [-46, -48], [-10, 2]], w1, [[16, 0], [-44, -68], [-46, -48], [-10, 2]]); c.strokeStyle = w2; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, -71); c.lineTo(-37, -63); c.stroke();
          c.fillStyle = w2; poly(c, [[-4, -58], [10, -43], [-4, -28], [-18, -43]]); c.fill(); c.fillStyle = w3; poly(c, [[-4, -50], [3, -43], [-4, -36], [-11, -43]]); c.fill();
          c.strokeStyle = w2; c.lineWidth = 3; c.setLineDash([5, 6]); c.beginPath(); c.moveTo(-61, -32); c.lineTo(-58, -11); c.stroke(); c.setLineDash([]);
          c.restore();
        };
        wings(.86, 10);
        c.fillStyle = body; c.beginPath(); c.moveTo(24, 2); c.bezierCurveTo(16, 18, -18, 16, -40, 5); c.bezierCurveTo(-24, -8, 8, -14, 24, 2); c.fill();
        c.fillStyle = w2; disc(c, 12, 1, 11.5); c.fill(); c.strokeStyle = body; c.lineWidth = 3; c.stroke();
        wings(1, 0);
        c.strokeStyle = body; c.lineWidth = 3; c.beginPath(); c.moveTo(27, -9); c.quadraticCurveTo(34, -28, 50, -28); c.moveTo(24, -10); c.quadraticCurveTo(26, -32, 38, -37); c.stroke(); c.fillStyle = w3; for (const [x, y] of [[50, -28], [38, -37]]) { disc(c, x, y, 4.2); c.fill(); c.stroke(); }
        c.fillStyle = body; disc(c, 25, 0, 11.5); c.fill(); c.fillStyle = '#fffaf0'; disc(c, 28, -2, 5.6); c.fill(); c.fillStyle = '#1a0f12'; disc(c, 29.5, -1.6, 2.8); c.fill();
      });
    },
  };
}
