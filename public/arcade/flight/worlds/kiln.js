// Kiln. Law: everything is wet clay under one warm light. The glaze is still running. The hero is a kettle on its own steam.
// Depth is in the glaze: far pots are bare, dim clay the size of hills; only what you can hit is glazed and bright.
import { TAU, h01, rep, tile, walls, lin, rad, disc, rr, hex, mix, rgba, hero, clamp, glow, spot, round as rim40 } from '../paint.js';
const PAL = [
  { wall: ['#2a0d1c', '#6d2029', '#d9582c'], clay: '#d2703f', glaze: ['#36b3a6', '#f7ead0', '#2b6fa0'], pot: '#2f86b3', ink: '#fff0dc', fire: [255, 150, 60] },
  { wall: ['#171a36', '#3b3a66', '#c47672'], clay: '#b98f8a', glaze: ['#f0bf3e', '#f8f2ea', '#d9583c'], pot: '#eab13c', ink: '#fff4e6', fire: [255, 170, 130] },
  { wall: ['#0f2a26', '#2c5a3c', '#d9b04e'], clay: '#c08a54', glaze: ['#f7f1e0', '#c8475a', '#58b58a'], pot: '#d14b60', ink: '#fff8e2', fire: [255, 214, 110] },
];
// vessel outlines, half-width by height (0 = the mouth, 1 = the foot)
const FORMS = [[[0, 45], [.1, 39], [.32, 52], [.62, 50], [1, 38]], [[0, 44], [.14, 41], [.5, 46], [.85, 41], [1, 42]], [[0, 47], [.2, 46], [.6, 41], [.86, 39], [1, 45]], [[0, 43], [.12, 38], [.45, 54], [.8, 45], [1, 40]]];
function vessel(c, form, h) { const P = form.map(([t, r]) => [r, t * h]); c.beginPath(); c.moveTo(-P[0][0], 0); c.lineTo(P[0][0], 0); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = (a[1] + b[1]) / 2; c.bezierCurveTo(a[0], m, b[0], m, b[0], b[1]); } c.lineTo(-P[P.length - 1][0], h); for (let i = P.length - 1; i > 0; i--) { const a = P[i], b = P[i - 1], m = (a[1] + b[1]) / 2; c.bezierCurveTo(-a[0], m, -b[0], m, -b[0], b[1]); } c.closePath(); }
export default function make({ px }, v) {
  const P = PAL[v % 3], clay = hex(P.clay), wl = P.wall.map(hex), D = [30, 6, 14], Lg = [255, 238, 210], gz = P.glaze.map(hex);
  // round, wet shading: dark edge, a long soft light at the left, bounce from the fire at the right
  const round = (c, col, k = 1) => lin(c, -52, 0, 54, 0, [0, rgba(mix(col, D, .42 * k))], [.2, rgba(mix(col, Lg, .3 * k))], [.36, rgba(mix(col, Lg, .12 * k))], [.62, rgba(mix(col, D, .1 * k))], [.88, rgba(mix(col, D, .5 * k))], [1, rgba(mix(col, P.fire, .3 * k))]);
  // far shelves: small bare pots, barely lighter than the dark behind them
  const shelf = tile(1100, 230, Math.min(px, 1.3), c => {
    for (let x = 30, i = 0; x < 1020; i++) { const hh = 74 + h01(i, 3) * 84, s = .5 + h01(i, 4) * .5, f = FORMS[Math.floor(h01(i, 5) * 4)], col = mix(wl[1], wl[0], .25 + h01(i, 6) * .3); c.save(); c.translate(x + 50 * s, 205 - hh); c.scale(s, 1); vessel(c, f, hh); c.fillStyle = lin(c, -50, 0, 50, 0, [0, rgba(mix(col, D, .25))], [.3, rgba(mix(col, wl[2], .2))], [1, rgba(mix(col, D, .3))]); c.fill(); c.restore(); x += 104 * s + 8 + h01(i, 7) * 46; }
    c.fillStyle = rgba(mix(wl[0], D, .3)); c.fillRect(0, 204, 1100, 12); c.fillStyle = rgba(mix(wl[1], wl[2], .25)); c.fillRect(0, 203, 1100, 3);
  });
  // nearer: jars as big as hills, with the rings a thumb leaves, lit along the bottom by the fire
  const jars = tile(1500, 660, Math.min(px, 1.3), c => {
    [[190, 3.3, 420, 0], [600, 4.4, 560, 3], [1010, 3, 330, 2], [1330, 3.2, 470, 0]].forEach(([x, s, hh, f], n) => {
      c.save(); c.translate(x, 660 - hh); c.scale(s, 1); const col = mix(wl[1], clay, .2 + (n % 2) * .1);
      vessel(c, FORMS[f], hh + 20); c.fillStyle = lin(c, -52, 0, 54, 0, [0, rgba(mix(col, D, .55))], [.26, rgba(mix(col, Lg, .13))], [.6, rgba(mix(col, D, .22))], [1, rgba(mix(col, D, .58))]); c.fill(); c.save(); c.clip();
      for (let y = 26, i = 0; y < hh; y += 15 + h01(i, n) * 9, i++) { c.lineWidth = 2.2; c.strokeStyle = 'rgba(20,2,10,.2)'; c.beginPath(); c.ellipse(0, y - 12, 60, 14, 0, 0, Math.PI); c.stroke(); c.strokeStyle = rgba(P.fire, .1); c.beginPath(); c.ellipse(0, y - 9, 60, 14, 0, 0, Math.PI); c.stroke(); }
      // a dribble of old glaze over the shoulder
      c.fillStyle = rgba(mix(gz[[0, 2, 1, 2][n]], wl[1], n === 2 ? .5 : .42)); c.beginPath(); c.moveTo(-60, -4); for (let i = 0; i < 9; i++) { const a = -60 + i * 13.4, dL = 46 + h01(i, n + 20) * 110; c.lineTo(a, 52); c.bezierCurveTo(a + 1, dL + 26, a + 12, dL + 26, a + 13.4, 52); } c.lineTo(60, -4); c.fill();
      c.fillStyle = lin(c, 0, 0, 0, hh, [0, 'rgba(0,0,0,0)'], [.45, rgba(P.fire, 0)], [1, rgba(P.fire, .55)]); c.fillRect(-70, 0, 140, hh + 20); c.restore();
      c.fillStyle = rgba(mix(col, D, .72)); c.beginPath(); c.ellipse(0, 0, FORMS[f][0][1], 15, 0, 0, TAU); c.fill(); c.strokeStyle = rgba(mix(col, Lg, .26)); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, FORMS[f][0][1], 15, 0, 0, TAU); c.stroke();
      c.restore();
    });
  });
  const ember = glow(px, P.fire);
  // running glaze: a skirt of drips that slowly lengthen, each with a bead at its end
  const drip = (c, w, base, seed, t, n = 6) => { c.beginPath(); c.moveTo(-w, -4); c.lineTo(-w, base); for (let i = 0; i < n; i++) { const x0 = -w + i * w * 2 / n, x1 = x0 + w * 2 / n, L = base + 14 + h01(seed, i) * 40 + 8 * Math.sin(t * .8 + seed + i * 1.9), m = (x0 + x1) / 2, q = (x1 - x0) * .34; c.quadraticCurveTo(x0 + 1.5, base, m - q, L - 6); c.quadraticCurveTo(m - q - 2, L + 7, m, L + 7); c.quadraticCurveTo(m + q + 2, L + 7, m + q, L - 6); c.quadraticCurveTo(x1 - 1.5, base, x1, base); } c.lineTo(w, -4); c.closePath(); };
  // pots stacked from the lip. Answers where one stands on the next
  function wall(c, gt, L, d, { t }) {
    const cuts = [0];
    for (let y = 0, i = 0; y < L; i++) {
      const hh = 116 + h01(gt.seed + d, i) * 46, f = FORMS[Math.floor(h01(gt.seed + d, i + 20) * 4)], g = gz[(gt.n + i) % 3], seed = gt.seed % 97 + i;
      c.save(); c.translate(0, y); vessel(c, f, hh); c.fillStyle = round(c, clay); c.fill(); c.save(); c.clip();
      c.strokeStyle = 'rgba(60,10,10,.2)'; c.lineWidth = 2; for (let q = hh - 34; q < hh - 8; q += 9) { c.beginPath(); c.ellipse(0, q - 8, 60, 10, 0, 0, Math.PI); c.stroke(); }
      // glaze always runs toward the floor, so on the hanging stack it runs back over the lip
      c.save(); if (d < 0) { c.translate(0, hh); c.scale(1, -1); } drip(c, 60, d < 0 ? hh * .52 : hh * .44, seed, t); c.fillStyle = 'rgba(50,6,10,.32)'; c.save(); c.translate(3, 5); c.fill(); c.restore(); c.fillStyle = round(c, g, .8); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.72)'; c.beginPath(); c.ellipse(-26, hh * .4, 4.6, hh * .2, .05, 0, TAU); c.fill(); disc(c, -24, hh * .7, 3.4); c.fill();
      c.fillStyle = 'rgba(30,4,10,.42)'; c.fillRect(-60, hh - 6, 120, 8); c.restore(); c.restore(); y += hh - 1; cuts.push(y);
    }
    // the lip: a fat, bright rolled rim
    c.fillStyle = 'rgba(40,6,12,.4)'; rr(c, -46, 12, 92, 10, 5); c.fill(); c.fillStyle = lin(c, -50, 0, 50, 0, [0, rgba(mix(Lg, clay, .3))], [.25, '#fffaf0'], [.7, rgba(mix(Lg, clay, .12))], [1, rgba(mix(Lg, clay, .5))]); rr(c, -50, 0, 100, 17, 8.5); c.fill(); c.fillStyle = 'rgba(120,40,20,.28)'; rr(c, -46, 11, 92, 5, 2.5); c.fill();
    return cuts;
  }
  return {
    wall, hoop: [[17, rgba(mix(clay, D, .6))], [10, P.clay], [3, rgba(mix(clay, Lg, .5))]],
    // the window is the mouth of a pot: each piece is a drip of glaze run over its rim
    rim(c, V, r, n, turn) {
      for (const [e, sh] of [[3.5, 1], [0, 0]]) rim40(c, r, n, turn, (i, on, w, big) => { if (!on) return; const len = (big ? 42 : 15 + h01(i, 61) * 16) + (n >= 40 ? 9 + 5 * Math.sin(V.t * 4 + i * 1.7) : 0), q = w / 2 + .8 + e; c.fillStyle = sh ? rgba(mix(clay, D, .75)) : P.glaze[big ? 1 : 0]; c.beginPath(); c.roundRect(-q, -len - e, q * 2, len + e + 3, [q * .9, q * .9, 0, 0]); c.fill(); if (!sh) { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-q * .4, -len + 10, 2.4, 4.6, .3, 0, TAU); c.fill(); } });
    },
    ink: P.ink, shade: 'rgba(50,14,8,.5)', halo: rgba(mix(wl[0], [0, 0, 0], .3), .8), dust: [P.clay, P.glaze[0], P.glaze[1]],
    draw(c, V) {
      const { W, cam, t } = V, puls = .5 + .5 * Math.sin(t * 1.7);
      c.fillStyle = lin(c, 0, 0, 0, 1000, [0, P.wall[0]], [.5, P.wall[1]], [1, P.wall[2]]); c.fillRect(0, 0, W, 1000);
      rep(cam * .06, 1100, W, (x, n) => { c.drawImage(shelf, x, 60, 1100, 230); c.drawImage(shelf, x - 480, 250, 1100, 230); }, 1);
      // the fire mouth, breathing
      const fx = W * .62 - (cam * .04) % 200; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, fx, 1010, 820, [0, rgba(P.fire, .75 + puls * .15)], [.35, rgba(P.fire, .3)], [1, rgba(P.fire, 0)]); c.fillRect(0, 0, W, 1000); c.restore();
      rep(cam * .2, 1500, W, x => c.drawImage(jars, x, 360, 1501, 660), 1);
      c.fillStyle = lin(c, 0, 820, 0, 1000, [0, rgba(P.fire, 0)], [1, rgba(P.fire, .5 + puls * .14)]); c.fillRect(0, 820, W, 180);
      c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const u = (h01(i, 1) + t * (.03 + h01(i, 2) * .05)) % 1, x = ((h01(i, 3) * (W + 80) - cam * .24 + Math.sin(t + i) * 24) % (W + 80) + W + 80) % (W + 80) - 40; spot(c, ember, x, 1020 - u * 900, 7 + h01(i, 4) * 7, (1 - u) * .8); } c.restore();
      walls(c, V, (gt, L, d) => { c.fillStyle = 'rgba(24,4,12,.3)'; c.fillRect(-30, 8, 86, L); wall(c, gt, L, d, V); });
      // steam, in soft fat puffs
      const st = clamp(V.hero.q / 500, 0, 1.4);
      V.trail.forEach((p, i) => { if (i % 2 || i < 2 || i > 30) return; c.fillStyle = `rgba(255,248,236,${Math.min(.8, (1 - i / 32) * .75 * (.4 + p.q / 420))})`; disc(c, p.sx + 8, p.y - 14 - i * 2.2, 7 + i * .95 + Math.sin(i * 2.1 + t * 3) * 1.5); c.fill(); });
      hero(c, V, () => {
        const pot = hex(P.pot), sq = V.hero.tap, dk = rgba(mix(pot, [16, 6, 26], .72)); c.scale(1.08 + sq * .12, 1.08 - sq * .12); c.lineCap = c.lineJoin = 'round';
        const spout = () => { c.beginPath(); c.moveTo(18, 6); c.quadraticCurveTo(37, 2, 41, -21); c.lineTo(53, -18); c.quadraticCurveTo(50, 15, 20, 21); c.closePath(); }, belly = () => { c.beginPath(); c.moveTo(-26, 20); c.bezierCurveTo(-42, -8, -22, -23, 0, -23); c.bezierCurveTo(22, -23, 42, -8, 26, 20); c.quadraticCurveTo(0, 29, -26, 20); c.closePath(); }, bow = () => { c.beginPath(); c.arc(0, -20, 25, Math.PI * 1.06, Math.PI * 1.94); };
        c.strokeStyle = dk; bow(); c.lineWidth = 13; c.stroke(); c.lineWidth = 7; spout(); c.stroke(); belly(); c.stroke();
        c.strokeStyle = P.glaze[1]; bow(); c.lineWidth = 6.5; c.stroke(); c.fillStyle = rgba(mix(pot, D, .2)); spout(); c.fill();
        c.fillStyle = rad(c, -10, -10, 48, [0, rgba(mix(pot, Lg, .6))], [.42, rgba(pot)], [1, rgba(mix(pot, D, .45))]); belly(); c.fill();
        // two brushed bands and a row of dabs, a cream lip on the spout, a bare clay foot
        c.save(); belly(); c.clip(); c.strokeStyle = P.glaze[1]; c.lineWidth = 3.6; c.beginPath(); c.ellipse(0, -8, 42, 9, 0, 0, Math.PI); c.stroke(); c.beginPath(); c.ellipse(0, 10, 42, 9, 0, 0, Math.PI); c.stroke(); c.fillStyle = P.glaze[1]; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(i * 13, 9.5 - i * i * .9, 3.6, 5, i * -.12, 0, TAU); c.fill(); } c.fillStyle = P.clay; c.fillRect(-40, 21, 80, 10); c.restore();
        c.strokeStyle = P.glaze[1]; c.lineWidth = 5; c.beginPath(); c.moveTo(41, -21); c.lineTo(53, -18); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-20, -7, 4, 8, .5, 0, TAU); c.fill();
        const lid = -23 - st * 12 - (st > .1 ? Math.abs(Math.sin(t * 30)) * 4 : 0); c.fillStyle = dk; c.beginPath(); c.ellipse(0, lid, 20, 8, st * .16, 0, TAU); c.fill(); c.fillStyle = rgba(mix(pot, Lg, .3)); c.beginPath(); c.ellipse(0, lid - .5, 16.5, 5, st * .16, 0, TAU); c.fill(); c.fillStyle = dk; disc(c, 0, lid - 8, 7.6); c.fill(); c.fillStyle = P.glaze[1]; disc(c, 0, lid - 8, 5); c.fill();
      }, .7);
    },
  };
}
