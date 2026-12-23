// Trench. Law: light is the only material. The openings glow; the walls are where the light isn't.
import { TAU, h01, rep, walls, rad, lin, glow, spot, tile, hex, rgba, mix, hero, clamp, round } from '../paint.js';
const PAL = [
  { top: '#17788a', mid: '#0c4358', bot: '#052030', lamp: hex('#9ff2df'), lip: hex('#ffc46b'), rock: '#020a10', body: '#d9fff6' },
  { top: '#66348c', mid: '#371c5c', bot: '#160a2c', lamp: hex('#ffb3e6'), lip: hex('#7de8ff'), rock: '#080310', body: '#ffe6f6' },
  { top: '#2f7f4c', mid: '#17492f', bot: '#072418', lamp: hex('#e6ff9a'), lip: hex('#ff9d84'), rock: '#020c06', body: '#f7ffdb' },
];
export default function make({ px }, v) {
  const P = PAL[v % 3], top = hex(P.top), mid = hex(P.mid), bot = hex(P.bot), gl = glow(px, P.lamp), gp = glow(px, P.lip), gw = glow(px, [255, 255, 255]);
  const edge = (seed, L) => { const pts = [[-38, 3], [-35, 0], [35, 0], [38, 3]]; let i = 0; for (let y = 30; y < L; y += 46, i++) pts.push([40 + h01(seed, i) * 20, y]); pts.push([60, L], [-60, L]); for (let y = L - L % 46; y > 26; y -= 46, i++) pts.push([-40 - h01(seed, i) * 20, y]); return pts; };
  // a bed of glowing sea grass, drawn once
  const bed = (seed, tall, a) => tile(900, tall + 40, Math.min(px, 1.5), c => {
    c.lineCap = 'round';
    for (let k = 0; k < 11; k++) {
      const x0 = 50 + k * 76 + h01(k, seed) * 40, n = 4 + Math.floor(h01(k, seed + 1) * 5), col = h01(k, seed + 2) < .3 ? P.lip : P.lamp;
      for (let i = 0; i < n; i++) { const hh = tall * (.3 + h01(k * 9 + i, seed + 3) * .62), x = x0 + (i - n / 2) * 11, lean = (h01(k * 9 + i, seed + 4) - .4) * 60; c.strokeStyle = lin(c, 0, tall + 40 - hh, 0, tall + 40, [0, rgba(col, a)], [1, rgba(col, 0)]); c.lineWidth = 3; c.beginPath(); c.moveTo(x, tall + 40); c.quadraticCurveTo(x, tall + 40 - hh * .6, x + lean, tall + 40 - hh); c.stroke(); c.globalCompositeOperation = 'lighter'; spot(c, col === P.lip ? gp : gl, x + lean, tall + 40 - hh, 15, a); c.fillStyle = rgba(col, Math.min(1, a * 1.5)); c.beginPath(); c.arc(x + lean, tall + 40 - hh, 3, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
    }
  });
  const beds = [bed(3, 170, .3), bed(8, 210, .55)];
  // the visitor: half-thickness and lift of its back along the body, 0 = snout, 1 = tail
  const thick = u => u < .3 ? 150 * Math.pow(Math.sin(u / .3 * Math.PI / 2), .62) : 150 * Math.pow(Math.cos((u - .3) / .7 * Math.PI / 2), 1.15) + 9;
  // a pillar of rock: dark, with whatever light reaches it along its edge, and a bar of lamps at the lip
  function wall(c, gt, L, d, V) {
    const { t, X } = V, hy = V.hero.y, pts = edge(gt.seed + d, L), dy = (hy - (gt.gy + d * gt.gap / 2)) * d, dx = X - gt.sx, cuts = [0]; for (let y = 88; y < L; y += 92) cuts.push(y);
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
    c.fillStyle = P.rock; c.fill(); c.fillStyle = rad(c, dx, dy, 430, [0, rgba(P.lamp, .5)], [.5, rgba(P.lamp, .14)], [1, rgba(P.lamp, 0)]); c.fill();
    c.fillStyle = lin(c, 0, 0, 0, 130, [0, rgba(P.lip, gt.passed ? .14 : .4)], [1, rgba(P.lip, 0)]); c.fill();
    c.strokeStyle = rad(c, dx, dy, 600, [0, rgba(P.lamp, 1)], [.45, rgba(P.lamp, .6)], [1, rgba(P.lamp, .3)]); c.lineWidth = 3.4; c.lineJoin = 'round'; c.stroke();
    // barnacles catch the light too
    c.beginPath(); for (let i = 0; i < L / 34; i++) { const y = 44 + i * 34, x = -26 + h01(gt.seed + d, 40 + i) * 52, r = 2 + h01(gt.seed + d, 70 + i) * 5; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.lineWidth = 2; c.stroke();
    // the lip: a bar of lamps. These are what you steer by
    const on = gt.passed ? .45 : 1;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = on * .8; c.drawImage(gp, -84, -26, 168, 58); c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) spot(c, gp, -30 + i * 15, 5, 24, (.6 + .3 * Math.sin(t * 3 + i * 1.7 + gt.n)) * on); c.restore();
    c.strokeStyle = rgba(P.lip, .35 + .65 * on); c.lineWidth = 4; c.beginPath(); c.moveTo(-36, 2); c.lineTo(36, 2); c.stroke();
    c.fillStyle = rgba(mix(P.lip, [255, 255, 255], .6), .3 + .7 * on); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-30 + i * 15, 6, 5.4, 0, TAU); c.fill(); }
    return cuts;
  }
  return {
    wall, hoop: [[16, rgba(P.lip, .22)], [4.5, '#ffffff']],
    // the window's rim is a string of lamps, lit one at a time
    rim(c, V, r, n, turn) {
      c.save(); c.globalCompositeOperation = 'lighter'; round(c, r, n, turn, (i, on, w, big) => on && spot(c, gp, 0, -13, (big ? 46 : 26) * (n >= 40 ? 1.35 + .2 * Math.sin(V.t * 5 - i * .8) : 1), .95)); c.restore();
      round(c, r, n, turn, (i, on, w, big) => { c.fillStyle = on ? rgba(mix(P.lip, [255, 255, 255], .75)) : rgba(P.lamp, .4); c.beginPath(); c.arc(0, -13, on ? big ? 9 : 5 : 2.4, 0, TAU); c.fill(); });
    },
    ink: '#eafff9', shade: 'rgba(0,10,16,.55)', halo: 'rgba(1,14,22,.72)', dust: [rgba(P.lamp), rgba(P.lip), '#ffffff'],
    draw(c, V) {
      const { W, cam, t, X } = V, hy = V.hero.y;
      c.fillStyle = lin(c, 0, 0, 0, 1000, [0, P.top], [.42, P.mid], [1, P.bot]); c.fillRect(0, 0, W, 1000);
      // light from a surface far above: a bright patch and slow shafts
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, W * .6, -120, 760, [0, rgba(P.lamp, .42)], [.4, rgba(P.lamp, .13)], [1, rgba(P.lamp, 0)]); c.fillRect(0, 0, W, 700);
      rep(cam * .05, 300, W, (x, n) => { const a = .075 + .05 * Math.sin(t * .5 + n * 2.3), w = 50 + h01(n, 2) * 80; c.fillStyle = lin(c, 0, 0, 0, 860, [0, rgba(P.lamp, a)], [1, rgba(P.lamp, 0)]); c.beginPath(); c.moveTo(x, -10); c.lineTo(x + w, -10); c.lineTo(x + w - 190, 860); c.lineTo(x - 300, 860); c.fill(); }, 2);
      c.restore();
      // the ridges behind: paler the further away, like hills in haze
      const ridge = (par, per, base, amp, col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(-60, 1010); rep(cam * par, per, W, (x, n) => c.quadraticCurveTo(x - per * .5, base - h01(n, k) * amp, x, base - amp * (.2 + .4 * h01(n, k + 1)))); c.lineTo(W + 200, 1010); c.fill(); };
      ridge(.07, 190, 860, 240, rgba(mix(mid, bot, .35)), 5);
      // something enormous swims past, the same way you're going, lit only by itself
      const L = 1560, u0 = (cam - 3750) / 5450, bx = W * .74 + u0 * (W * .3 + L), by = 455 + Math.sin(t * .3) * 26;
      if (bx > -60 && bx < W + L + 60) {
        const N = 34, up = [], dn = [], at = u => [bx - u * L, by + Math.sin(u * 4.2 - t * .8) * 46 * u * u + u * 20];
        for (let i = 0; i <= N; i++) { const u = i / N, [x, y] = at(u), h = thick(u); up.push([x, y - h * .82]); dn.push([x, y + h]); }
        const path = () => { c.beginPath(); up.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); for (let i = N; i >= 0; i--) c.lineTo(dn[i][0], dn[i][1]); c.closePath(); };
        const [tx, ty] = at(1), wag = Math.sin(4.2 - t * .8) * 40;
        const fluke = () => { c.beginPath(); c.moveTo(tx + 60, ty); c.quadraticCurveTo(tx - 40, ty - 40, tx - 150, ty - 170 + wag); c.quadraticCurveTo(tx - 84, ty - 10, tx - 96, ty + wag * .3); c.quadraticCurveTo(tx - 74, ty + 40, tx - 130, ty + 160 + wag); c.quadraticCurveTo(tx - 30, ty + 50, tx + 60, ty); };
        const [fx, fy] = at(.3), fl = Math.sin(t * .7) * 50, fin = () => { c.beginPath(); c.moveTo(fx + 70, fy + 96); c.quadraticCurveTo(fx - 40, fy + 250 + fl * .4, fx - 250, fy + 330 + fl); c.quadraticCurveTo(fx - 170, fy + 190 + fl * .3, fx - 70, fy + 110); c.closePath(); };
        const skin = lin(c, 0, by - 130, 0, by + 160, [0, rgba(mix(mid, P.lamp, .2))], [.35, rgba(mix(mid, bot, .55))], [1, rgba(mix(bot, [0, 0, 0], .35))]);
        c.fillStyle = skin; fluke(); c.fill(); path(); c.fill();
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineWidth = 2.4;
        c.strokeStyle = rgba(P.lamp, .34); c.beginPath(); up.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); fluke(); c.stroke();
        // throat grooves
        c.strokeStyle = rgba(P.lamp, .13); c.beginPath(); for (let k = 0; k < 6; k++) for (let i = 1; i <= 13; i++) { const u = .02 + k * .008 + i / 13 * (.36 - k * .025), [x, y] = at(u), h = thick(u) * (.36 + k * .105); i > 1 ? c.lineTo(x, y + h) : c.moveTo(x, y + h); } c.stroke();
        // its lamps: three rows, with a wave of brightness running back along them
        for (const [q, n, r, k] of [[.2, 26, 15, .9], [-.42, 19, 9, .55], [-.62, 14, 7, .4]]) for (let i = 0; i < n; i++) { const u = .15 + i / n * .8, [x, y] = at(u); if (x < -20 || x > W + 20) continue; const b = .25 + .75 * Math.pow(.5 + .5 * Math.sin(t * 1.9 - i * .45), 3); spot(c, gl, x, y + thick(u) * q, r * (1 - u * .4) * 1.7, k * b); }
        c.restore();
        c.fillStyle = rgba(mix(bot, [0, 0, 0], .1)); fin(); c.fill(); c.strokeStyle = rgba(P.lamp, .3); c.stroke();
        const [ex, ey] = at(.115); c.fillStyle = rgba(mix(bot, [0, 0, 0], .5)); c.beginPath(); c.arc(ex, ey - 6, 25, 0, TAU); c.fill(); c.save(); c.globalCompositeOperation = 'lighter'; spot(c, gl, ex, ey - 6, 66, .75); c.restore(); c.fillStyle = P.body; c.beginPath(); c.arc(ex, ey - 6, 13, 0, TAU); c.fill(); c.fillStyle = P.rock; c.beginPath(); c.arc(ex + 3, ey - 5, 7, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + 6, ey - 9, 2.6, 0, TAU); c.fill();
      }
      ridge(.17, 150, 930, 190, rgba(mix(bot, mid, .16)), 15); rep(cam * .17, 900, W, x => c.drawImage(beds[0], x, 770, 900, 210));
      ridge(.34, 120, 985, 120, rgba(mix(bot, [0, 0, 0], .45)), 25); rep(cam * .34, 900, W, x => c.drawImage(beds[1], x, 770, 900, 250));
      c.fillStyle = rgba(P.lamp, 1);
      for (let i = 0; i < 64; i++) { const p = .3 + h01(i, 1) * .9, x = ((h01(i, 2) * (W + 100) - cam * p * .8) % (W + 100) + W + 100) % (W + 100) - 50, y = (h01(i, 3) * 1000 + t * 14 * p) % 1000, d = Math.hypot(x - X, y - hy); c.globalAlpha = clamp(.9 - d / 600, .16, .9); c.fillRect(x, y, 1.6 + p * 2, 1.6 + p * 2); }
      c.globalAlpha = 1;
      // the hero's light on the water, and a warm column of light standing in every opening
      c.save(); c.globalCompositeOperation = 'lighter'; spot(c, gl, X, hy, 400 + V.hero.tap * 110, .34 + V.hero.tap * .16);
      for (const gt of V.gates) { if (gt.sx < -200 || gt.sx > W + 200) continue; const a = gt.passed ? .1 : .3, g0 = gt.gy - gt.gap / 2, g1 = gt.gy + gt.gap / 2; c.globalAlpha = 1; c.fillStyle = lin(c, 0, g0, 0, g1, [0, rgba(P.lip, a)], [.36, rgba(P.lip, a * .16)], [.64, rgba(P.lip, a * .16)], [1, rgba(P.lip, a)]); c.fillRect(gt.sx - 35, g0, 70, g1 - g0); }
      c.restore();
      walls(c, V, (gt, L, d) => wall(c, gt, L, d, V));
      // the lantern jelly: its arms follow the path it has flown, the bell snaps on a tap
      const tp = V.hero.tap, dead = V.hero.dead, bend = clamp(V.hero.a, -.42, .6);
      const at = i => { const p = V.trail[Math.min(V.trail.length - 1, i * 2)]; return p && !dead ? clamp((p.y - hy) * .62, -70, 90) : 0; };
      c.lineCap = c.lineJoin = 'round'; c.save(); c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 6; k++) { const o = (k - 2.5) * 7; c.strokeStyle = rgba(P.lamp, k % 2 ? .5 : .85); c.lineWidth = k % 2 ? 2.6 : 4.6; c.beginPath(); c.moveTo(X - 9, hy + o * .8 + 6); for (let i = 1; i < 9; i++) c.lineTo(X - 9 - i * 9.5 * (1 - (k % 2) * .25), hy + 6 + at(i) + o * (1 + i * .05) + Math.sin(t * 6 - i * .8 + k * 1.3) * i * .85 + i * i * .3); c.stroke(); }
      spot(c, gl, X, hy, 96, .75); c.restore();
      c.save(); c.translate(X, hy); c.rotate(dead ? V.hero.spin : 1.12 + bend * .5); c.scale(1 - tp * .24, 1 + tp * .32);
      const bell = r => { c.beginPath(); c.moveTo(-r, 9); c.bezierCurveTo(-r * 1.12, -r * 1.42, r * 1.12, -r * 1.42, r, 9); for (let i = 0; i < 4; i++) { const x = r - i * r / 2; c.quadraticCurveTo(x - r / 4, 21 + tp * 5, x - r / 2, 9); } };
      bell(32); c.fillStyle = rad(c, 0, -10, 44, [0, 'rgba(255,255,255,.95)'], [.5, rgba(mix(P.lamp, [255, 255, 255], .35), .85)], [1, rgba(P.lamp, .5)]); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke();
      c.fillStyle = rgba(P.lip, 1); c.beginPath(); c.ellipse(0, -8, 12.5, 11, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(0, -9, 5.5, 5, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.arc(-3, -9, 20, Math.PI * 1.08, Math.PI * 1.42); c.stroke(); c.restore();
    },
  };
}
