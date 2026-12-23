// Loom. Law: everything is woven. The horizontal threads part around the hero, a moth folded from cloth.
import { TAU, h01, rep, tile, fill, walls, rr, disc, poly, trail, hero, rad, hex, rgba, mix } from '../paint.js';
const PAL = [
  { bg: '#efe0bd', far: '#e0c594', a: '#b5382a', b: '#24365f', c: '#dc9a28', d: '#2f7263', ink: '#2b1a17', thread: 'rgba(110,62,34,.38)', hi: 'rgba(255,252,238,.55)', open: '#fffaf0', wing: ['#b5382a', '#f3e6c6', '#dc9a28'] },
  { bg: '#1f2a4a', far: '#2f3f6d', a: '#e2623e', b: '#f0dcae', c: '#e9ab3a', d: '#3f7f77', ink: '#f7ecd2', thread: 'rgba(8,12,30,.5)', hi: 'rgba(196,208,255,.2)', open: '#5a6fae', wing: ['#e2623e', '#f7ecd2', '#e9ab3a'] },
  { bg: '#dccbd3', far: '#cdb2c2', a: '#5f2348', b: '#2c5a5a', c: '#e07a4a', d: '#8c3f5e', ink: '#2c1526', thread: 'rgba(90,34,66,.32)', hi: 'rgba(255,248,252,.6)', open: '#fff7fb', wing: ['#2c5a5a', '#f3e2ea', '#e07a4a'] },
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
  return {
    ink: P.ink, shade: v === 1 ? 'rgba(10,14,30,.5)' : 'rgba(255,246,224,.7)', dust: [P.a, P.c, v % 3 === 1 ? P.b : P.d],
    draw(c, V) {
      const { W, cam, t, X } = V;
      c.fillStyle = P.bg; c.fillRect(0, 0, W, 1000);
      // a big stepped sun, then two ranges of stepped hills
      c.fillStyle = P.c; const sx = W * .66 - (cam * .04) % 300, st = 26;
      for (let i = -6; i <= 6; i++) { const ww = Math.round(Math.sqrt(49 - i * i) * 1.02) * st; c.fillRect(sx - ww, 330 + i * st, ww * 2, st + .6); }
      c.fillStyle = P.bg; for (let i = 0; i < 4; i++) c.fillRect(sx - 220, 380 + i * 40, 440, 6 + i * 4);
      for (const [par, per, base, amp, s1, s2] of [[.12, 54, 620, 210, P.far, P.c], [.28, 62, 780, 200, P.d, v % 3 === 1 ? '#5fa596' : P.b]]) rep(cam * par, per, W, (x, n) => {
        const q = Math.abs(((n % 14) + 14) % 14 - 7) / 7, top = base - amp * Math.round(q * 7) / 7 + (h01(Math.floor(n / 14), 3) - .5) * 90;
        c.fillStyle = s1; c.fillRect(x, top, per + .8, 1000 - top); c.fillStyle = s2; c.fillRect(x, top, per + .8, 9); c.fillRect(x, top + 64, per + .8, 5); c.fillRect(x, top + 150, per + .8, 3);
        c.fillStyle = P.bg; if (n % 2) c.fillRect(x + per / 2 - 8, top + 34, 16, 16); else { c.globalAlpha = .45; c.fillRect(x + per / 2 - 5, top + 104, 10, 10); c.globalAlpha = 1; }
      });
      // stepped birds, a flock at a time, crossing the plain cloth above
      rep(cam * .08 - t * 5, 340, W, (x, n) => { const m = Math.floor(h01(n, 21) * 3), y0 = 90 + h01(n, 22) * 190; for (let i = 0; i <= m + 1; i++) { const bx = x + i * 62 - (i & 1) * 12, y = y0 + (i & 1) * 46 + i * 9, f = Math.sin(t * 3 + i * 2 + n) > 0 ? 1 : -1; c.fillStyle = i % 3 === 1 ? P.d : P.a; for (let k = 0; k < 4; k++) { c.fillRect(bx + 4 + k * 8, y - f * k * 6, 8.4, 7); c.fillRect(bx - 4 - k * 8, y - f * k * 6, 8.4, 7); } c.fillRect(bx - 4, y, 16, 9); } });
      c.save(); c.translate(-(cam * .28 % 8), 0); c.fillStyle = fill(c, weave); c.fillRect(0, 0, W + 8, 1000); c.restore();
      // the weft parts around the moth: light comes through the opening, and the upright warp shows inside it
      const hy = V.hero.y, C = 50 + V.hero.tap * 40;
      c.fillStyle = rad(c, X, hy, 190, [0, rgba(open, .95)], [.4, rgba(open, .55)], [1, rgba(open, 0)]); c.save(); c.translate(0, hy); c.scale(1, .62 + V.hero.tap * .2); c.translate(0, -hy); c.fillRect(X - 200, hy - 200, 400, 400); c.restore();
      c.strokeStyle = P.thread; c.lineWidth = 1.8; c.beginPath(); for (let d = -150; d <= 150; d += 10) { const hh = (C + 8) * Math.exp(-d * d / 13000); c.moveTo(X + d, hy - hh); c.lineTo(X + d, hy + hh); } c.stroke();
      const xs = [], ex = []; for (let x = -10; x < W + 50; x += Math.abs(x + 12 - X) < 270 ? 18 : 46) { xs.push(x); const d = x - X; ex.push(Math.abs(d) < 330 ? C * Math.exp(-d * d / 13000) : 0); }
      c.beginPath();
      for (let y = 11; y < 1000; y += 22) {
        const dy = y - hy, near = dy * dy < 160000 ? Math.exp(-dy * dy / 21000) * dy / Math.sqrt(dy * dy + 190) : 0, ph = t * 1.1 + y;
        for (let i = 0; i < xs.length; i++) { const yy = y + near * ex[i] + Math.sin(xs[i] * .011 + ph) * 2.6; i ? c.lineTo(xs[i], yy) : c.moveTo(xs[i], yy); }
      }
      c.lineWidth = 3; c.stroke(); c.translate(0, 2.8); c.strokeStyle = P.hi; c.lineWidth = 1.7; c.stroke(); c.translate(0, -2.8);
      walls(c, V, (gt, L) => {
        const T = bands[gt.n % 3];
        c.fillStyle = 'rgba(20,8,4,.24)'; c.fillRect(-30, 14, 90, L);
        for (let y = 14; y < L; y += 176) c.drawImage(T, -44, y, 88, 176);
        // the rod it hangs from, flush with the lip
        c.fillStyle = body; rr(c, -54, 0, 108, 17, 8); c.fill(); c.fillStyle = pale; c.fillRect(-44, 3, 88, 3.4); c.fillStyle = P.c; for (const x of [-54, 54]) { disc(c, x, 8.5, 11); c.fill(); } c.strokeStyle = body; c.lineWidth = 2.4; for (const x of [-54, 54]) { disc(c, x, 8.5, 11); c.stroke(); }
      });
      // the loose thread behind the moth
      c.strokeStyle = P.a; c.lineWidth = 4.5; c.lineCap = c.lineJoin = 'round'; trail(c, V, 14, 7); c.stroke();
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
