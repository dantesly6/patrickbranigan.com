// Press. Law: three inks and the paper, nothing else. Overlaps make the other colours. A tap knocks the inks apart.
// Like a real print, the bee and the stems are knocked out of the garden first, so a badly lined-up ink shows bare paper.
import { TAU, h01, rep, tile, fill, walls, disc, rr, hero, round } from '../paint.js';
const PAL = [['#f7f0df', '#ffb91f', '#ff5b49', '#007f92'], ['#f3f0ea', '#f7a8c4', '#2fae78', '#4b3fa8'], ['#fbf3e4', '#8fd6e8', '#ff8a3c', '#b3204f']];
export default function make({ px }, v) {
  const [paper, A, B, C] = PAL[v % 3];
  const dots = (col, r, s) => tile(s, s, px, c => { c.fillStyle = col; disc(c, s / 2, s / 2, r); c.fill(); for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) { disc(c, x, y, r); c.fill(); } });
  const D = [A, B, C].map(k => dots(k, 3.7, 15)), light = [A, B, C].map(k => dots(k, 2.3, 15));
  // a sky of dots that thin out as they fall
  const sky = tile(150, 420, px, c => { c.fillStyle = A; for (let j = 0; j < 28; j++) for (let i = -1; i < 11; i++) { const r = 5.2 * (1 - j / 28); if (r > .5) { disc(c, i * 15 + (j % 2) * 7.5, j * 15, r); c.fill(); } } });
  const grain = tile(160, 160, px, c => { c.fillStyle = paper; for (let i = 0; i < 210; i++) { c.globalAlpha = .3 + h01(i, 3) * .5; c.fillRect(h01(i, 1) * 160, h01(i, 2) * 160, 1.6, 1.6); } });
  const petals = (c, x, y, r, n, a) => { for (let i = 0; i < n; i++) { const q = a + i * TAU / n; c.beginPath(); c.ellipse(x + Math.cos(q) * r * .58, y + Math.sin(q) * r * .58, r * .46, r * .25, q, 0, TAU); c.fill(); } };
  const leaves = (c, L) => { c.beginPath(); for (let y = 118; y < L; y += 82) for (const s of [-1, 1]) { c.moveTo(0, y + 34); c.quadraticCurveTo(s * 20, y - 12, s * 58, y - 20); c.quadraticCurveTo(s * 46, y + 26, 0, y + 34); } };
  const frill = (c, g) => { c.beginPath(); for (let i = -2; i <= 2; i++) { const a = i * -.16, x = i * 21; c.moveTo(x + (15 + g) * Math.cos(a), 40 + (15 + g) * Math.sin(a)); c.ellipse(x, 40, 15 + g, 36 + g, a, 0, TAU); } };
  const wings = (c, V, wing, f) => { for (const s of [1, 0]) { c.save(); c.translate(-1 - s * 13, -17); c.rotate(-.42 - s * .5 + wing); f(s); c.restore(); } };
  // a stem under a flat flower head whose edge is the lip: the paper knocked out for it, then what each ink lays down
  const knock = (c, L) => { c.fillStyle = c.strokeStyle = paper; c.lineJoin = c.lineCap = 'round'; c.fillRect(-42, 0, 84, L); rr(c, -52, -3, 104, 24, 7); c.fill(); frill(c, 5); c.fill(); c.lineWidth = 9; leaves(c, L); c.fill(); c.stroke(); };
  const stem = (c, k, ink, F, L) => {
    c.fillStyle = ink; if (k === 0) c.fillRect(-36, 10, 72, L);
    if (k === 1) { frill(c, 0); c.fill(); c.fillStyle = F; c.fillRect(-36, 70, 30, L); }
    if (k === 2) { rr(c, -48, 0, 96, 17, 5); c.fill(); c.fillRect(-36, 74, 6, L); c.fillRect(30, 74, 6, L); leaves(c, L); c.fill(); }
  };
  const petal = (c, w, h, e) => { c.beginPath(); c.ellipse(0, -h * .5 - 2, w + e, h * .5 + e, 0, 0, TAU); c.fill(); };
  return {
    // one stem by itself, its inks in register
    wall(c, gt, L) { c.save(); knock(c, L); c.globalCompositeOperation = 'multiply'; for (let k = 0; k < 3; k++) stem(c, k, [A, B, C][k], fill(c, D[k]), L); c.restore(); const cuts = [0]; for (let y = 82; y < L; y += 82) cuts.push(y); return cuts; },
    // the window is a flower: every piece is a petal
    hoop: [[13, paper], [5, C]],
    rim(c, V, r, n, turn) {
      const grow = n >= 40 ? 1.2 + .1 * Math.sin(V.t * 6) : 1; c.save(); round(c, r, n, turn, (i, on, w, big) => { c.fillStyle = paper; if (on) petal(c, big ? 15 : 13, (big ? 46 : 33) * grow, 3.5); else { disc(c, 0, -12, 5.5); c.fill(); c.fillStyle = C; disc(c, 0, -12, 2.4); c.fill(); } });
      c.globalCompositeOperation = 'multiply'; round(c, r, n, turn, (i, on, w, big) => { if (!on) return; c.fillStyle = big ? C : i % 2 ? A : B; petal(c, big ? 15 : 13, (big ? 46 : 33) * grow, 0); c.fillStyle = fill(c, D[i % 2 ? 1 : 0]); petal(c, 6, big ? 24 : 18, 0); }); c.restore();
    },
    ink: C, shade: 'rgba(255,250,238,.85)', halo: paper, dust: [A, B, C],
    draw(c, V) {
      const { W, cam, t } = V, sl = V.hero.tap, wing = Math.sin(t * 38) * .3 + sl * .5;
      c.fillStyle = paper; c.fillRect(0, 0, W, 1000);
      const off = [[-12 * sl - 1.6, 8 * sl + 1], [13 * sl + 1.8, -9 * sl], [2 * sl, 11 * sl - 1]], inks = f => { c.save(); c.globalCompositeOperation = 'multiply'; for (let k = 0; k < 3; k++) { c.save(); c.translate(off[k][0], off[k][1]); c.fillStyle = c.strokeStyle = [A, B, C][k]; f(k, [A, B, C][k], fill(c, D[k]), fill(c, light[k])); c.restore(); } c.restore(); };
      // each layer carries its own screen of dots along with it
      const layer = (par, f) => { c.save(); c.translate(-(cam * par % 15), 0); f(); c.restore(); };
      // the garden: flowers the size of houses
      inks((k, ink, F, Lt) => {
        if (k === 0) { c.fillStyle = fill(c, sky); c.fillRect(-20, 0, W + 40, 420); c.fillStyle = ink; }
        layer(.12, () => rep(cam * .12, 520, W, (sx, n) => { const x = sx + cam * .12 % 15;
          const y = 300 + h01(n, 1) * 230, r = 150 + h01(n, 2) * 90, a = h01(n, 3) * TAU + t * .02;
          if (k === 0) { c.fillStyle = Lt; disc(c, x, y, r * 1.35); c.fill(); c.fillStyle = ink; disc(c, x, y, r * .34); c.fill(); }
          if (k === 1) { c.fillStyle = n % 2 ? F : Lt; petals(c, x, y, r, 9, a); if (n % 2) { c.fillStyle = ink; disc(c, x, y, r * .17); c.fill(); } }
          if (k === 2) { c.fillStyle = Lt; c.fillRect(x - 9, y + r * .36, 18, 1000); }
        }));
        // a hill of dots to stand on
        if (k === 2 || k === 0) layer(.21, () => { const o = cam * .21; c.fillStyle = k ? Lt : F; c.beginPath(); c.moveTo(-30, 1020); for (let x = -30; x <= W + 60; x += 30) c.lineTo(x, 885 - 46 * Math.sin((x + o - o % 15) / 260) - 18 * Math.sin((x + o - o % 15) / 97) + (k ? 0 : 26)); c.lineTo(W + 60, 1020); c.fill(); });
        layer(.3, () => rep(cam * .3, 390, W, (sx, n) => { const x = sx + cam * .3 % 15;
          const y = 700 + h01(n, 4) * 120, r = 90 + h01(n, 5) * 50, a = h01(n, 6) * TAU;
          if (k === 0 && n % 2) { c.fillStyle = ink; petals(c, x, y, r, 7, a); }
          if (k === 1) { c.fillStyle = ink; if (n % 2) { disc(c, x, y, r * .28); c.fill(); } else { c.fillStyle = F; petals(c, x, y, r, 6, a); } }
          if (k === 2) { c.fillStyle = ink; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y + r * .3); c.quadraticCurveTo(x + 24, y + 160, x + 4, 1010); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + 12 + s * 42, y + 190 + s * 26, 52, 19, s * -.5, 0, TAU); c.fill(); } if (!(n % 2)) { disc(c, x, y, r * .24); c.fill(); } }
        }));
      });
      // knock out: bare paper under everything that matters
      c.fillStyle = c.strokeStyle = paper; c.lineJoin = c.lineCap = 'round';
      walls(c, V, (gt, L) => knock(c, L));
      hero(c, V, () => { c.beginPath(); c.ellipse(0, 0, 41, 33, 0, 0, TAU); c.fill(); disc(c, 27, -2, 21); c.fill(); c.lineWidth = 11; c.beginPath(); c.moveTo(32, -12); c.quadraticCurveTo(38, -28, 50, -26); c.stroke(); wings(c, V, wing, () => { c.beginPath(); c.ellipse(0, -24, 20, 36, 0, 0, TAU); c.fill(); }); });
      // where it has flown, as a dotted line
      inks((k, ink, F) => {
        if (k === 2) { c.lineWidth = 6; c.setLineDash([.1, 19]); c.lineDashOffset = -(cam % 19); c.beginPath(); V.trail.forEach((p, i) => i > 4 && (i > 5 ? c.lineTo(p.sx, p.y) : c.moveTo(p.sx, p.y))); c.stroke(); c.setLineDash([]); }
        walls(c, V, (gt, L) => stem(c, k, ink, F, L));
        // the bee
        hero(c, V, () => {
          if (k === 0) { c.fillStyle = ink; c.beginPath(); c.ellipse(0, 0, 35, 27, 0, 0, TAU); c.fill(); }
          if (k === 1) wings(c, V, wing, s => { c.fillStyle = s ? F : ink; c.beginPath(); c.ellipse(0, -24, 15, 31, 0, 0, TAU); c.fill(); });
          if (k === 2) { c.fillStyle = ink; c.save(); c.beginPath(); c.ellipse(0, 0, 35, 27, 0, 0, TAU); c.clip(); c.fillRect(-23, -30, 11, 60); c.fillRect(-4, -30, 11, 60); c.restore(); disc(c, 27, -2, 15); c.fill(); c.lineWidth = 4; c.beginPath(); c.moveTo(32, -12); c.quadraticCurveTo(38, -30, 51, -27); c.moveTo(-33, 1); c.lineTo(-45, 3); c.stroke(); disc(c, 51, -27, 4.4); c.fill(); }
        });
      });
      hero(c, V, () => { c.fillStyle = paper; disc(c, 31, -5, 5.4); c.fill(); });
      c.fillStyle = fill(c, grain); c.fillRect(0, 0, W, 1000);
    },
  };
}
