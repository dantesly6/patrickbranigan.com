// Vespers. Law: every shape is a pane of glass, held in lead and lit from behind. The hero is a bubble, so it floats up.
import { TAU, h01, rep, tile, walls, rad, lin, disc, poly, hex, mix, rgba, glow, spot, hero, round } from '../paint.js';
const PAL = [
  { sky: ['#151a4e', '#28307c', '#1d4a80', '#46307f', '#173760'], warm: ['#ffb52e', '#ff6f3c', '#ffd873', '#e8344e', '#ff9348'], sun: hex('#ffdf9a'), rose: ['#5f86ea', '#9a78ea', '#46b2dc', '#c583ea', '#74d3ea'] },
  { sky: ['#3d0f2e', '#5e1838', '#7a2340', '#46164e', '#2c0f3c'], warm: ['#58e0c8', '#a5f0b5', '#2ea9c4', '#e6f7a0', '#49c98e'], sun: hex('#ffb0a0'), rose: ['#e65a80', '#f0936f', '#c84e96', '#ea7f98', '#f5b684'] },
  { sky: ['#0f3a34', '#155044', '#1c6450', '#124a5c', '#0d2f3f'], warm: ['#ff9ecb', '#ffcf6e', '#ff6f91', '#fff0b8', '#d77bff'], sun: hex('#e6ffd0'), rose: ['#4fc792', '#8fe3ac', '#46b0bc', '#b8e27f', '#6bd3c8'] },
];
export default function make({ px }, v) {
  const P = PAL[v % 3], LEAD = '#08070f', TW = 960;
  // one bay of the window: a jittered net of panes around a rose
  const bay = tile(TW, 1000, Math.min(px, 1.2), c => {
    const N = 8, M = 8, pt = (i, j) => { const ii = (i + N) % N, e = j <= 0 || j >= M; return [i * TW / N + (h01(ii * 31 + j, 1) - .5) * 74, j * 1000 / M + (e ? 0 : (h01(ii * 31 + j, 2) - .5) * 74)]; };
    c.lineJoin = 'round'; c.strokeStyle = LEAD;
    for (let i = -1; i <= N; i++) for (let j = 0; j < M; j++) {
      const a = pt(i, j), b = pt(i + 1, j), d = pt(i + 1, j + 1), e = pt(i, j + 1), ii = (i + N) % N;
      (h01(ii, j + 20) < .5 ? [[a, b, d], [a, d, e]] : [[a, b, e], [b, d, e]]).forEach((q, k) => { const s = hex(P.sky[Math.floor(h01(ii * 7 + j, 30 + k) * 5)]), cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2; poly(c, q); c.fillStyle = rad(c, cx, cy, 130, [0, rgba(mix(s, [255, 255, 255], .16))], [1, rgba(mix(s, [0, 0, 0], .18))]); c.fill(); c.lineWidth = 6; c.stroke(); });
    }
    const x = 480, y = 430;
    for (const [n, r0, r1, set] of [[16, 176, 262, 1], [8, 78, 176, 0], [8, 26, 78, 1]]) for (let i = 0; i < n; i++) { const a = i * TAU / n, b = a + TAU / n, s = hex((set ? P.rose : P.sky)[(i * 2 + n) % 5]); c.beginPath(); c.arc(x, y, r1, a, b); c.arc(x, y, r0, b, a, true); c.closePath(); c.fillStyle = rad(c, x, y, r1, [0, rgba(mix(s, hex(P.sky[0]), set ? .2 : .05))], [1, rgba(mix(s, hex(P.sky[0]), set ? .5 : .3))]); c.fill(); c.lineWidth = 7; c.stroke(); }
    disc(c, x, y, 26); c.fillStyle = rgba(mix(P.sun, hex(P.sky[0]), .3)); c.fill(); c.stroke();
  });
  const gs = glow(px, P.sun);
  // a column of panes, and the lip: answers where the lead runs across, which is where it breaks
  function wall(c, gt, L) {
    const cuts = [0]; c.lineJoin = 'round'; c.strokeStyle = LEAD;
    c.fillStyle = LEAD; c.fillRect(-45, 4, 90, L);
    for (let y = 5, i = 0; y < L; i++) {
      const hh = 58 + h01(gt.seed, i) * 44, k = h01(gt.seed, i + 50), col = q => P.warm[Math.floor(h01(gt.seed, i * 3 + q + 90) * 5)];
      const at = (x, yy) => [x, yy], sets = i === 0 ? [[at(-40, 5), at(40, 5), at(40, 30), at(-40, 30)]]
        : k < .4 ? [[at(-40, y), at(40, y), at(-40, y + hh)], [at(40, y), at(40, y + hh), at(-40, y + hh)]]
        : k < .7 ? [[at(-40, y), at(0, y + hh / 2), at(-40, y + hh)], [at(40, y), at(0, y + hh / 2), at(40, y + hh)], [at(-40, y), at(40, y), at(0, y + hh / 2)], [at(-40, y + hh), at(40, y + hh), at(0, y + hh / 2)]]
        : [[at(-40, y), at(40, y), at(40, y + hh), at(-40, y + hh)]];
      sets.forEach((q, n) => { const s = i === 0 ? P.sun : hex(col(n)); poly(c, q); c.fillStyle = lin(c, -40, 0, 44, 0, [0, rgba(mix(s, [255, 255, 255], .34))], [.5, rgba(s)], [1, rgba(mix(s, [40, 0, 30], .3))]); c.fill(); c.lineWidth = 6; c.stroke(); });
      y += i === 0 ? 27 : hh; if (i) cuts.push(y);
    }
    // the lip: one white-hot pane, lit so it throws a little light down the glass behind it
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = lin(c, 0, 20, 0, 150, [0, rgba(P.sun, .5)], [1, rgba(P.sun, 0)]); c.fillRect(-40, 20, 80, 130); c.restore();
    c.fillStyle = LEAD; c.fillRect(-53, 3, 106, 27); c.fillStyle = lin(c, -50, 0, 50, 0, [0, '#ffffff'], [.6, rgba(mix(P.sun, [255, 255, 255], .4))], [1, rgba(P.sun)]); c.fillRect(-50, 0, 100, 22); c.fillStyle = LEAD; for (const x of [-20, 16]) c.fillRect(x, 0, 4, 24);
    return cuts;
  }
  return {
    wall, hoop: [[13, LEAD], [4, '#fff6dc']],
    // the window is a rose window, glazed one pane at a time
    rim(c, V, r, n, turn) {
      round(c, r, n, turn, (i, on, w, big) => { const h = big ? 34 : 21, q = w / 2; poly(c, [[-q, 0], [q, 0], [q * 1.05, -h], [-q * 1.05, -h]]); if (!on) { c.fillStyle = 'rgba(8,7,15,.34)'; c.fill(); return; } const s = hex(P.warm[i * 2 % 5]); c.fillStyle = lin(c, 0, 0, 0, -h, [0, rgba(mix(s, [255, 255, 255], n >= 40 ? .75 : .45))], [1, rgba(s)]); c.fill(); c.strokeStyle = LEAD; c.lineWidth = 3.4; c.lineJoin = 'round'; c.stroke(); });
      if (n >= 40) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, 0, 0, r + 110, [0, rgba(P.sun, 0)], [r / (r + 110), rgba(P.sun, .5 + .12 * Math.sin(V.t * 5))], [1, rgba(P.sun, 0)]); c.beginPath(); c.arc(0, 0, r + 110, 0, TAU); c.arc(0, 0, r, 0, TAU, true); c.fill(); c.restore(); }
    },
    ink: '#fff6dc', shade: 'rgba(8,6,20,.6)', halo: 'rgba(8,7,15,.85)', dust: [P.warm[0], P.warm[1], '#ffffff'],
    draw(c, V) {
      const { W, cam, t } = V;
      rep(cam * .24, TW, W, x => c.drawImage(bay, x, 0, TW + 1, 1000), 1);
      // the sun walks behind the glass: every pane it stands behind wakes up, and long bars of light lean out from it
      const sx = W * (.56 + .4 * Math.sin(t * .23)), sy = 400 + 190 * Math.cos(t * .17);
      c.save(); c.globalCompositeOperation = 'overlay'; c.fillStyle = rad(c, sx, sy, 660, [0, rgba(P.sun, .95)], [.42, rgba(P.sun, .42)], [1, 'rgba(0,0,20,.44)']); c.fillRect(0, 0, W, 1000);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, sx, sy, 900, [0, rgba(P.sun, .13)], [1, rgba(P.sun, 0)]); c.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + t * .05, q = .1 + h01(i, 5) * .09; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - q) * 1500, sy + Math.sin(a - q) * 1500); c.lineTo(sx + Math.cos(a + q) * 1500, sy + Math.sin(a + q) * 1500); } c.fill();
      spot(c, gs, sx, sy, 420, .36); c.restore(); c.fillStyle = rad(c, sx, sy, 105, [0, rgba(mix(P.sun, [255, 255, 255], .45), .8)], [.55, rgba(P.sun, .55)], [1, rgba(P.sun, 0)]); disc(c, sx, sy, 105); c.fill();
      walls(c, V, (gt, L) => { c.fillStyle = 'rgba(4,2,14,.4)'; c.fillRect(-52, 16, 104, L); wall(c, gt, L); });
      // a thread of small bubbles behind it, then the bubble itself: a ring of six thin panes round clear glass
      c.lineWidth = 2; V.trail.forEach((p, i) => { if (i < 4 || i > 34 || i % 5) return; const r = 8.5 - i * .17; c.strokeStyle = `rgba(255,255,255,${.95 - i * .024})`; c.fillStyle = 'rgba(255,255,255,.2)'; disc(c, p.sx - 6, p.y + Math.sin(i + t * 4) * 5, r); c.fill(); c.stroke(); });
      hero(c, V, () => {
        const q = V.hero.tap, wob = Math.sin(t * 6) * .04;
        c.save(); c.globalCompositeOperation = 'lighter'; spot(c, gs, 0, 0, 96, .8); c.restore();
        c.scale(1 + q * .24 + wob, 1 - q * .22 - wob);
        c.fillStyle = LEAD; disc(c, 0, 0, 35.5); c.fill();
        c.fillStyle = rad(c, -7, -8, 34, [0, '#ffffff'], [.6, '#dff3ff'], [1, '#a9c8f0']); disc(c, 0, 0, 20); c.fill();
        ['#ff9fce', '#ffe08a', '#9ff0d8', '#8fc6ff', '#d3a6ff', '#ffb89a'].forEach((col, i) => { const a = i * TAU / 6 + t * .5; c.beginPath(); c.arc(0, 0, 32, a, a + TAU / 6 - .09); c.arc(0, 0, 22.5, a + TAU / 6 - .13, a, true); c.closePath(); c.fillStyle = col; c.fill(); });
        c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 27, -2.7, -1.75); c.stroke(); c.fillStyle = '#ffffff'; disc(c, 10, 14, 3); c.fill();
        c.fillStyle = '#1a1430'; for (const x of [1, 12]) { c.beginPath(); c.ellipse(x, -3, 2.6, 3.8, 0, 0, TAU); c.fill(); }
      }, .2);
    },
  };
}
