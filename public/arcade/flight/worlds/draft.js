// Draft. Law: pencil until you pass, then built. The hero is a drafting pencil, and it draws the line it flies.
import { TAU, h01, rep, tile, fill, walls, disc, rr, poly, trail, hero, lin, rad, hex, mix, rgba, round } from '../paint.js';
const PAL = [
  { paper: '#f1f4f1', grid: 'rgba(60,110,170,.15)', line: '#2a5599', sky: ['#5fbecb', '#ffe9b4'], sun: '#fff3cf', w: ['#d9583a', '#f2b13a', '#187f86', '#fbf4e2'], pen: '#e2432f' },
  { paper: '#1b3a6c', grid: 'rgba(200,225,255,.13)', line: '#dceaff', sky: ['#f0806f', '#ffe2a2'], sun: '#fff4d6', w: ['#7a3d8c', '#f4c95d', '#d94c66', '#fff3e2'], pen: '#ffcf4a' },
  { paper: '#f7eddc', grid: 'rgba(140,80,50,.14)', line: '#8a3f2a', sky: ['#2c4a78', '#e39ab0'], sun: '#ffe6c4', w: ['#2b7f67', '#f4d06a', '#c94f41', '#fbf1dd'], pen: '#2f5d9e' },
];
export default function make({ px }, v) {
  const P = PAL[v % 3], MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', W4 = P.w.map(hex), sky = P.sky.map(hex), ln = hex(P.line), wash = rgba(mix(hex(P.paper), ln, .2)), D = [40, 16, 60];
  const grid = tile(40, 40, px, c => { c.fillStyle = P.grid; c.fillRect(0, 0, 40, 2); c.fillRect(0, 0, 2, 40); });
  const star = (a, b, d) => tile(48, 48, px, c => { c.fillStyle = a; c.fillRect(0, 0, 48, 48); c.fillStyle = b; for (let k = 0; k < 2; k++) { c.save(); c.translate(24, 24); c.rotate(k * Math.PI / 4); c.fillRect(-13, -13, 26, 26); c.restore(); } c.fillStyle = d; disc(c, 24, 24, 7); c.fill(); for (const [x, y] of [[0, 0], [48, 0], [0, 48], [48, 48]]) { disc(c, x, y, 7); c.fill(); } c.strokeStyle = 'rgba(0,0,0,.1)'; c.lineWidth = 1.5; c.strokeRect(0, 0, 48, 48); });
  const T = [star(P.w[0], P.w[3], P.w[1]), star(P.w[2], P.w[3], P.w[1]), star(P.w[1], P.w[2], P.w[3])];
  // every part of the city is one path that is either drawn in pencil or filled in
  const shape = (c, on, f, path) => { path(); if (on) { c.fillStyle = f; c.fill(); } else c.stroke(); };
  const door = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h + w / 2); c.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y); c.closePath(); };
  // built things stand in one light, from the left, and fade into the sky with distance
  const lit = (c, x0, x1, col, haze) => { const q = mix(col, mix(sky[0], sky[1], .6), haze); return lin(c, x0, 0, x1, 0, [0, rgba(mix(q, [255, 255, 255], .2))], [.4, rgba(q)], [1, rgba(mix(q, D, .24 * (1 - haze * .5)))]); };
  function tower(c, gt, L, on) {
    const m = gt.n % 3;
    if (on) { c.fillStyle = fill(c, T[m]); c.fillRect(-38, 12, 76, L); c.fillStyle = lin(c, -38, 0, 38, 0, [0, 'rgba(255,255,255,.36)'], [.4, 'rgba(255,255,255,0)'], [1, 'rgba(30,14,70,.42)']); c.fillRect(-38, 12, 76, L); } else { c.fillStyle = wash; c.fillRect(-38, 12, 76, L); c.save(); c.lineWidth = 1.8; c.globalAlpha = .5; c.beginPath(); for (let y = 40; y < L; y += 26) { c.moveTo(-38, y + 26); c.lineTo(38, y - 14); } c.stroke(); c.restore(); c.strokeRect(-38, 12, 76, L); }
    for (let y = 78; y < L; y += 150) { const niche = () => { c.beginPath(); c.moveTo(-15, y + 58); c.lineTo(-15, y + 12); c.arc(0, y + 12, 15, Math.PI, 0); c.lineTo(15, y + 58); c.closePath(); }; niche(); c.fillStyle = on ? rgba(mix(W4[2], D, .5)) : P.paper; c.fill(); c.save(); c.strokeStyle = on ? P.w[3] : P.line; c.lineWidth = on ? 5 : 3; c.stroke(); c.restore(); }
    if (on) { c.fillStyle = 'rgba(40,16,60,.4)'; c.fillRect(-46, 18, 92, 9); c.fillStyle = P.w[3]; rr(c, -52, 0, 104, 20, 4); c.fill(); c.fillStyle = P.w[1]; c.fillRect(-52, 13, 104, 5); } else { c.fillStyle = P.line; rr(c, -52, 0, 104, 19, 3); c.fill(); }
  }
  function scene(c, V, on) {
    const { W, cam, t } = V; c.strokeStyle = P.line; c.lineJoin = 'round';
    // terraces of small houses on a hill, a long way off
    c.lineWidth = 1.6; c.globalAlpha = on ? 1 : .34;
    rep(cam * .05, 74, W, (x, n) => { const hh = 250 + 130 * Math.sin(n * .5) + h01(n, 31) * 60, y = 1000 - hh, m = Math.floor(h01(n, 32) * 3), flat = h01(n, 33) < .4; shape(c, on, on ? lit(c, x, x + 74, W4[3], .55) : 0, () => rr(c, x, y, 74, hh + 10, 0)); shape(c, on, on ? lit(c, x, x + 74, W4[m], .5) : 0, () => { c.beginPath(); if (flat) { c.arc(x + 37, y, 26, Math.PI, 0); } else { c.moveTo(x - 4, y); c.lineTo(x + 37, y - 40); c.lineTo(x + 78, y); } c.closePath(); }); shape(c, on, on ? rgba(mix(W4[2], sky[0], .45)) : 0, () => door(c, x + 28, y + 62, 18, 36)); });
    // domed towers
    c.lineWidth = 2.2; c.globalAlpha = on ? 1 : .55;
    rep(cam * .12, 430, W, (x, n) => {
      const hh = 330 + h01(n, 1) * 170, r = 70 + h01(n, 2) * 46, y = 1000 - hh, m = n & 1, col = W4[m ? 2 : 0], X1 = x + r * 2;
      shape(c, on, on ? lit(c, x, X1, W4[3], .12) : 0, () => rr(c, x, y, r * 2, hh + 10, 0));
      const dome = () => { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - r * .3, y - r * 1.1, x + r * .7, y - r * 1.3, x + r, y - r * 1.95); c.bezierCurveTo(x + r * 1.3, y - r * 1.3, x + r * 2.3, y - r * 1.1, x + r * 2, y); c.closePath(); };
      shape(c, on, on ? lit(c, x - r * .1, X1 + r * .1, col, .08) : 0, dome);
      if (on) { c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; c.beginPath(); for (const q of [-.62, -.2, .24, .66]) { c.moveTo(x + r * (1 + q), y); c.bezierCurveTo(x + r * (1 + q * 1.35), y - r * .95, x + r * (1 + q * .4), y - r * 1.35, x + r, y - r * 1.9); } c.stroke(); c.strokeStyle = P.line; c.lineWidth = 2.2; }
      shape(c, on, on ? rgba(W4[1]) : 0, () => { disc(c, x + r, y - r * 2.02, 9); }); shape(c, on, on ? rgba(W4[1]) : 0, () => rr(c, x - 6, y - 8, r * 2 + 12, 16, 3));
      for (let i = 0; i < 3; i++) shape(c, on, on ? rgba(mix(W4[m ? 0 : 2], D, .1)) : 0, () => door(c, x + r * (.36 + i * .5), y + 120, r * .28, 68));
      if (!on) { c.beginPath(); c.moveTo(x + r, y - r * 2.6); c.lineTo(x + r, 1000); c.moveTo(x - 60, y); c.lineTo(X1 + 60, y); c.setLineDash([14, 9]); c.stroke(); c.setLineDash([]); c.globalAlpha = .26; disc(c, x + r, y - r * .74, r * 1.24); c.stroke(); c.globalAlpha = .55; }
    });
    // a tiled arcade along the front
    c.lineWidth = 2.6; c.globalAlpha = on ? 1 : .8;
    rep(cam * .28, 250, W, (sx, n) => {
      c.save(); c.translate(sx, 0); const x = 0, y = 790, m = ((n % 3) + 3) % 3; if (on) { c.fillStyle = rgba(mix(W4[2], D, .5)); c.fillRect(x + 30, y + 60, 190, 220); c.fillStyle = rgba(mix(W4[1], [255, 255, 255], .2)); disc(c, x + 125, y + 128, 13); c.fill(); c.fillStyle = rgba(W4[1], .25); disc(c, x + 125, y + 128, 40); c.fill(); }
      shape(c, on, on ? fill(c, T[m]) : null, () => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 250, y); c.lineTo(x + 250, 1010); c.lineTo(x + 210, 1010); c.lineTo(x + 210, y + 150); c.arc(x + 125, y + 150, 85, 0, Math.PI, true); c.lineTo(x + 40, 1010); c.lineTo(x, 1010); c.closePath(); });
      if (on) { c.strokeStyle = P.w[3]; c.lineWidth = 9; c.beginPath(); c.arc(x + 125, y + 150, 85, Math.PI, 0); c.stroke(); c.strokeStyle = P.line; c.lineWidth = 2.6; }
      shape(c, on, P.w[3], () => rr(c, x - 2, y - 18, 254, 22, 0)); if (on) { c.fillStyle = 'rgba(40,16,60,.22)'; c.fillRect(x - 2, y + 4, 254, 9); } else { disc(c, x + 125, y + 150, 85); c.setLineDash([8, 8]); c.stroke(); c.setLineDash([]); }
      c.restore();
    });
    c.globalAlpha = 1; c.lineWidth = 4.4;
    walls(c, V, (gt, L) => { if (on) { c.fillStyle = 'rgba(40,16,60,.25)'; c.fillRect(-30, 14, 86, L); } tower(c, gt, L, on); });
  }
  return {
    // a wall you break was built after all: it comes down in tiles
    wall(c, gt, L) { c.strokeStyle = P.line; c.lineWidth = 4.4; c.lineJoin = 'round'; tower(c, gt, L, true); const cuts = [0]; for (let y = 69; y < L; y += 75) cuts.push(y); return cuts; },
    // the window is set out like a protractor, and tiled one piece at a time
    hoop: [[11, P.paper], [3.4, P.line]],
    rim(c, V, r, n, turn) {
      round(c, r, n, turn, (i, on, w, big) => {
        const h = big ? 32 : 20, q = Math.min(w / 2, big ? 16 : 12); c.strokeStyle = P.line; c.lineWidth = 2.4;
        if (!on) { c.beginPath(); c.moveTo(0, -5); c.lineTo(0, big ? -24 : -14); c.stroke(); return; }
        c.fillStyle = P.paper; c.fillRect(-q - 3, -h - 6, q * 2 + 6, h + 5); c.fillStyle = big ? P.w[1] : P.w[i % 2 ? 0 : 2]; c.fillRect(-q, -h - 3, q * 2, h); c.fillStyle = P.w[3]; poly(c, [[0, -h - 1], [q - 2, -3 - h / 2], [0, -5], [2 - q, -3 - h / 2]]); c.fill(); c.fillStyle = big ? P.w[0] : P.w[1]; disc(c, 0, -3 - h / 2, big ? 5 : 3); c.fill(); c.strokeRect(-q, -h - 3, q * 2, h);
      });
    },
    ink: P.line, shade: v === 1 ? 'rgba(10,24,54,.5)' : 'rgba(255,255,255,.8)', halo: v % 3 === 1 ? 'rgba(20,42,80,.9)' : 'rgba(255,253,246,.94)', dust: [P.pen, P.w[2], P.w[1]],
    draw(c, V) {
      const { W, X, t, cam } = V, y = V.hero.y, lean = 84;
      c.fillStyle = P.paper; c.fillRect(0, 0, W, 1000); c.save(); c.translate(-(cam % 40), 0); c.fillStyle = fill(c, grid); c.fillRect(0, 0, W + 50, 1000); c.restore();
      // ahead of the pencil: lines, with every opening measured
      const fx = q => X + 10 + (y - q) / 1000 * lean * 2, front = () => { c.lineTo(fx(-10), -10); c.lineTo(fx(1010), 1010); };
      c.save(); c.beginPath(); c.moveTo(W + 10, -10); front(); c.lineTo(W + 10, 1010); c.clip();
      // the setting-out: the sun as a compass circle, sight lines to one far point
      c.strokeStyle = P.line; c.globalAlpha = .22; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 9; i++) { c.moveTo(W * .7, 640); c.lineTo(W * .7 + Math.cos(i * TAU / 18 + Math.PI) * 1700, 640 + Math.sin(i * TAU / 18 + Math.PI) * 1700); } c.stroke(); c.globalAlpha = .4; for (const r of [74, 80]) { disc(c, W * .72 - (cam * .02) % 90, 230, r); c.stroke(); } c.globalAlpha = 1;
      scene(c, V, false);
      c.strokeStyle = c.fillStyle = P.pen; c.lineWidth = 3; c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 24px ${MONO}`;
      for (const gt of V.gates) { const x = gt.sx + 78, a = gt.gy - gt.gap / 2 + 3, b = gt.gy + gt.gap / 2 - 3; if (x > W + 90 || x < 0) continue; c.beginPath(); c.moveTo(x, a); c.lineTo(x, b); c.moveTo(x - 13, a); c.lineTo(x + 13, a); c.moveTo(x - 13, b); c.lineTo(x + 13, b); c.moveTo(x - 7, a + 14); c.lineTo(x, a + 2); c.lineTo(x + 7, a + 14); c.moveTo(x - 7, b - 14); c.lineTo(x, b - 2); c.lineTo(x + 7, b - 14); c.stroke(); c.save(); c.translate(x + 22, gt.gy); c.rotate(-Math.PI / 2); c.fillText(Math.round(gt.gap) + ' mm', 0, 0); c.restore(); }
      c.restore();
      // behind it: the finished city, in morning light
      c.save(); c.beginPath(); c.moveTo(-10, -10); front(); c.lineTo(-10, 1010); c.clip(); c.fillStyle = lin(c, 0, 0, 0, 1000, [0, P.sky[0]], [.72, P.sky[1]]); c.fillRect(0, 0, W, 1000);
      const sx = X * .5, sy = 236; c.fillStyle = rad(c, sx, sy, 330, [0, rgba(hex(P.sun), .9)], [.3, rgba(hex(P.sun), .4)], [1, rgba(hex(P.sun), 0)]); c.fillRect(0, 0, X + 200, 600); c.fillStyle = P.sun; disc(c, sx, sy, 64); c.fill();
      c.fillStyle = 'rgba(255,255,255,.82)'; rep(cam * .08, 330, X + 160, (x, n) => { const q = 90 + h01(n, 51) * 240; for (const [a, b, w] of [[0, 0, 130], [34, -20, 80], [-26, 20, 96]]) { rr(c, x + a, q + b, w, 20, 10); c.fill(); } });
      scene(c, V, true); c.restore();
      // the edge between them is a bright wet line
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 7; c.beginPath(); c.moveTo(fx(-10), -10); c.lineTo(fx(1010), 1010); c.stroke(); c.strokeStyle = P.line; c.lineWidth = 2; c.beginPath(); c.moveTo(fx(-10) + 4.5, -10); c.lineTo(fx(1010) + 4.5, 1010); c.stroke();
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 10; trail(c, V, 26); c.stroke(); c.strokeStyle = P.pen; c.lineWidth = 5; c.stroke();
      hero(c, V, () => {
        const f = V.hero.tap; c.lineJoin = 'round'; c.scale(1.12, 1.12);
        if (f > .03) { c.fillStyle = P.w[1]; poly(c, [[-48, -10], [-54 - f * 40, 0], [-48, 10]]); c.fill(); }
        c.strokeStyle = v % 3 === 1 ? '#122a52' : '#ffffff'; c.lineWidth = 9; poly(c, [[-52, -12], [-42, -34], [-12, -13], [18, -13], [43, 0], [18, 13], [-12, 13], [-42, 34], [-52, 12]]); c.stroke();
        c.fillStyle = rgba(mix(W4[2], [0, 0, 0], .12)); poly(c, [[-26, -12], [-43, -33], [-10, -12]]); c.fill(); poly(c, [[-26, 12], [-43, 33], [-10, 12]]); c.fill();
        c.fillStyle = P.pen; poly(c, [[-34, -13], [18, -13], [18, 13], [-34, 13]]); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-34, -13, 52, 7); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-34, 6, 52, 7);
        c.fillStyle = '#f7ddb0'; poly(c, [[18, -13], [40, 0], [18, 13]]); c.fill(); c.fillStyle = '#26262b'; poly(c, [[31, -5.3], [44, 0], [31, 5.3]]); c.fill();
        c.fillStyle = '#d5d8de'; c.fillRect(-42, -13, 9, 26); c.fillStyle = '#f08a96'; rr(c, -53, -12, 12, 24, 5); c.fill();
        c.fillStyle = '#ffffff'; disc(c, 5, -2, 6.4); c.fill(); c.fillStyle = '#1b1b22'; disc(c, 7, -1.6, 3.4); c.fill();
      });
    },
  };
}
