// Escapement. Law: nothing moves except on the tick. The hero is a wind-up beetle; the openings step with the clock.
import { TAU, h01, rep, tile, fill, walls, lin, rad, disc, rr, rgba, hex, mix, hero, clamp, glow, spot, round } from '../paint.js';
const PAL = [
  { en: ['#17594e', '#041512'], brass: ['#5b3a10', '#f4d683', '#b98931', '#4a2d0b'], shell: '#c2273d', jewel: '#ff4d6a', line: 'rgba(170,240,214,.10)' },
  { en: ['#263f86', '#070c22'], brass: ['#4d5563', '#f3f6fb', '#a6afbd', '#3a404c'], shell: '#e8932b', jewel: '#5fd0ff', line: 'rgba(190,210,255,.10)' },
  { en: ['#6e2836', '#1a070c'], brass: ['#6b3322', '#ffc9a3', '#cf7c56', '#4c2014'], shell: '#1f8f86', jewel: '#ffd45f', line: 'rgba(255,205,190,.10)' },
];
function cog(c, r, n, tooth) { c.beginPath(); for (let i = 0; i < n; i++) { const a = i * TAU / n, s = TAU / n; c.arc(0, 0, r - tooth, a, a + s * .42); c.arc(0, 0, r, a + s * .54, a + s * .88); } c.closePath(); }
export default function make({ px }, v) {
  const P = PAL[v % 3], [b0, b1, b2, b3] = P.brass;
  const metal = (c, w) => lin(c, -w, 0, w, 0, [0, b0], [.22, b1], [.5, b2], [.78, b3], [1, b2]);
  const guil = tile(120, 120, px, c => { c.strokeStyle = P.line; c.lineWidth = 1.5; for (let r = 10; r < 90; r += 10) for (const [x, y] of [[0, 0], [120, 0], [0, 120], [120, 120]]) { disc(c, x, y, r); c.stroke(); } });
  const wheel = (r, n) => tile(r * 2 + 8, r * 2 + 8, px, c => {
    c.translate(r + 4, r + 4); cog(c, r, n, r * .07); c.fillStyle = lin(c, -r, -r, r, r, [0, b1], [.35, b2], [.7, b0], [1, b2]); c.fill();
    c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); c.beginPath(); c.arc(0, 0, r * .78, .12, TAU / 5 - .12); c.arc(0, 0, r * .24, TAU / 5 - .36, .36, true); c.fill(); c.restore(); }
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2; disc(c, 0, 0, r * .83); c.stroke(); c.fillStyle = b0; disc(c, 0, 0, r * .12); c.fill(); c.fillStyle = P.jewel; disc(c, 0, 0, r * .065); c.fill();
  });
  const big = [wheel(330, 48), wheel(210, 32), wheel(150, 24)], small = wheel(31, 12);
  const gj = glow(px, hex(P.jewel)), gb = glow(px, hex(b1));
  // where the second hand is: it jumps, then waits
  const jump = ({ beat }) => { const k = Math.floor(beat); return [k + clamp((beat - k) * 5, 0, 1), Math.exp((k - beat) * 5)]; };
  // a toothed rack with a wheel behind its lip
  function wall(c, gt, L, d, V) {
    const [snap, tick] = jump(V), cuts = [0, 98]; for (let y = 210; y < L; y += 120) cuts.push(y);
    c.fillStyle = metal(c, 40); c.beginPath(); c.moveTo(-36, 6); for (let y = 24; y < L; y += 26) { c.lineTo(-36, y); c.lineTo(-47, y + 5); c.lineTo(-47, y + 13); c.lineTo(-36, y + 18); } c.lineTo(-36, L); c.lineTo(36, L); for (let y = 24 + Math.floor((L - 24) / 26) * 26; y >= 24; y -= 26) { c.lineTo(36, y + 18); c.lineTo(47, y + 13); c.lineTo(47, y + 5); c.lineTo(36, y); } c.lineTo(36, 6); c.fill();
    c.fillStyle = 'rgba(0,0,0,.42)'; rr(c, -20, 100, 40, L, 20); c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.stroke();
    for (let y = 150; y < L; y += 120) { c.fillStyle = P.jewel; disc(c, 0, y, 9); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; disc(c, -3, y - 3, 2.6); c.fill(); }
    c.fillStyle = b0; disc(c, 0, 54, 35); c.fill(); c.save(); c.translate(0, 54); c.rotate(snap * TAU / 12 * (gt.n % 2 ? 1 : -1)); c.drawImage(small, -35, -35, 70, 70); c.restore();
    c.fillStyle = metal(c, 48); rr(c, -50, 0, 100, 19, 4); c.fill(); c.strokeStyle = rgba(hex(P.en[1]), .8); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-50, 20); c.lineTo(50, 20); c.stroke(); c.fillStyle = rgba(mix(hex(b1), [255, 255, 255], .45 + tick * .55)); c.fillRect(-49, 0, 98, 5.5); if (tick > .04) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = tick * .7; c.drawImage(gb, -90, -22, 180, 52); c.restore(); } c.fillStyle = b3; for (const x of [-35, 35]) { disc(c, x, 10, 4); c.fill(); }
    return cuts;
  }
  return {
    wall, hoop: [[17, rgba(mix(hex(P.en[1]), [0, 0, 0], .2))], [11, b2], [3, b1]],
    // the window is a wheel, cut one tooth at a time. Whole, it turns with the clock
    rim(c, V, r, n) {
      const all = n >= 40, [snap, tick] = jump(V), dk = rgba(mix(hex(P.en[1]), [0, 0, 0], .2));
      round(c, r, n, all ? snap * TAU / 40 : 0, (i, on, w, big) => { if (!on) { c.fillStyle = rgba(hex(b1), .5); c.fillRect(-1.4, -16, 2.8, 8); return; } const h = big ? 30 : 19, q = big ? 11 : 8; c.beginPath(); c.moveTo(-q - 3, 2); c.lineTo(-q + 2, -h); c.lineTo(q - 2, -h); c.lineTo(q + 3, 2); c.closePath(); c.strokeStyle = dk; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(); c.fillStyle = i % 2 ? b1 : b2; c.fill(); if (big) { c.fillStyle = P.jewel; disc(c, 0, -h * .5, 6); c.fill(); if (all) { c.save(); c.globalCompositeOperation = 'lighter'; spot(c, gj, 0, -h * .5, 40 + tick * 30, .6 + tick * .4); c.restore(); } } });
    },
    ink: '#fff3d2', shade: 'rgba(3,12,10,.6)', halo: rgba(mix(hex(P.en[1]), [0, 0, 0], .2), .82), dust: [b1, b2, P.jewel],
    draw(c, V) {
      const { W, cam, t } = V, k = Math.floor(V.beat), snap = k + clamp((V.beat - k) * 5, 0, 1), q = V.beat - k, tick = Math.exp(-q * 5);
      c.fillStyle = rad(c, W * .5, 440, Math.max(760, W * .62), [0, P.en[0]], [1, P.en[1]]); c.fillRect(0, 0, W, 1000);
      c.save(); c.translate(-((cam * .06) % 120), 0); c.fillStyle = fill(c, guil); c.fillRect(0, 0, W + 130, 1000); c.restore();
      // the train of wheels behind, each turning one tooth per tick
      const turn = (T, x, y, a, al) => { c.save(); c.globalAlpha = al; c.translate(x, y); c.rotate(a); c.drawImage(T, -T.uw / 2, -T.uh / 2, T.uw, T.uh); c.restore(); };
      rep(cam * .11, 900, W, (x, n) => { turn(big[0], x + 200, 330, snap * TAU / 48, .24); turn(big[1], x + 690, 560, -snap * TAU / 32 + .1, .24); }, 1);
      rep(cam * .26, 700, W, (x, n) => { turn(big[2], x + 160, 930, snap * TAU / 24, .36); turn(big[2], x + 520, 60 + h01(n, 2) * 40, -snap * TAU / 24, .3); }, 1);
      // the dial you're flying across: sixty marks, one of them lit, and a sweep hand that jumps, then shivers
      const cx = W * .5, cy = 500, R = 442, now = ((k % 60) + 60) % 60, sh = Math.exp(-q * 9) * Math.sin(q * 60) * .03;
      c.save(); c.translate(cx, cy); c.strokeStyle = rgba(hex(b1), .3); c.lineWidth = 2; for (const r of [R + 14, R - 44]) { disc(c, 0, 0, r); c.stroke(); }
      for (const [five, w, r0, al] of [[0, 3, R - 16, .42], [1, 11, R - 34, .6]]) { c.beginPath(); for (let i = 0; i < 60; i++) if ((i % 5 === 0) === !!five) { const s = Math.sin(i * TAU / 60), o = -Math.cos(i * TAU / 60); c.moveTo(s * r0, o * r0); c.lineTo(s * (R + 4), o * (R + 4)); } c.strokeStyle = rgba(hex(b1), al); c.lineWidth = w; c.stroke(); }
      const hand = (a, len, w, al, tail) => { c.save(); c.rotate(a); c.fillStyle = rgba(hex(b1), al); c.beginPath(); c.moveTo(-w, tail); c.lineTo(-w * .35, -len); c.lineTo(w * .35, -len); c.lineTo(w, tail); c.fill(); c.restore(); };
      hand(snap * TAU / 720 + 2.2, 250, 11, .3, 40); hand(snap * TAU / 240 + .6, 360, 8, .3, 50);
      c.save(); c.globalCompositeOperation = 'lighter'; const la = now * TAU / 60; spot(c, gj, Math.sin(la) * (R - 6), -Math.cos(la) * (R - 6), 46 + tick * 40, .5 + tick * .5); c.restore();
      c.save(); c.rotate(now * TAU / 60 + sh); c.fillStyle = P.jewel; c.globalAlpha = .75; c.fillRect(-2, -R + 24, 4, R + 63); c.strokeStyle = P.jewel; c.lineWidth = 4; disc(c, 0, 100, 13); c.stroke(); c.globalAlpha = 1; c.restore();
      c.fillStyle = b2; disc(c, 0, 0, 17); c.fill(); c.fillStyle = b0; disc(c, 0, 0, 8); c.fill(); c.restore();
      walls(c, V, (gt, L) => { c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(-34, 10, 94, L); wall(c, gt, L, 1, V); });
      hero(c, V, () => {
        const w = V.hero.tap, flap = V.hero.dead ? 0 : Math.sin(t * 60) * .22, s = hex(P.shell), dk = rgba(mix(hex(P.en[1]), [0, 0, 0], .3)); c.lineJoin = c.lineCap = 'round';
        c.save(); c.globalCompositeOperation = 'lighter'; spot(c, gb, 0, 0, 84, .34); c.restore();
        // the key on its back unwinds after each tap
        c.save(); c.translate(-28, 6); c.rotate(.12); c.strokeStyle = dk; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 0); c.lineTo(-15, 0); c.stroke(); c.strokeStyle = b1; c.lineWidth = 6; c.stroke(); c.translate(-20, 0); c.scale(1, Math.cos(V.hero.wind) * .9 + (Math.cos(V.hero.wind) < 0 ? -.1 : .1)); const bow = () => { c.beginPath(); c.moveTo(4, 0); c.bezierCurveTo(0, -9, -2, -25, -14, -24); c.bezierCurveTo(-27, -22, -22, -5, -13, 0); c.bezierCurveTo(-22, 5, -27, 22, -14, 24); c.bezierCurveTo(-2, 25, 0, 9, 4, 0); c.closePath(); }; bow(); c.strokeStyle = dk; c.lineWidth = 6; c.stroke(); c.fillStyle = b1; c.fill(); c.fillStyle = b0; for (const o of [-14.5, 14.5]) { disc(c, -13, o, 3.6); c.fill(); } c.restore();
        // gauze wings, then the wing cases, which lift on a tap
        for (const o of [1, 0]) { c.save(); c.translate(2 - o * 9, -12); c.rotate(-.2 - o * .42 + flap + w * .5); c.fillStyle = `rgba(255,250,228,${o ? .5 : .8})`; c.beginPath(); c.ellipse(-17, -23, 11, 31, -.5, 0, TAU); c.fill(); c.strokeStyle = dk; c.lineWidth = 2; c.stroke(); c.restore(); }
        c.fillStyle = dk; c.beginPath(); c.ellipse(0, 3, 35, 26, 0, 0, TAU); c.fill(); disc(c, 27, 4, 17.5); c.fill();
        c.fillStyle = metal(c, 40); c.beginPath(); c.ellipse(0, 8, 28, 16, 0, 0, TAU); c.fill();
        c.save(); c.translate(16, -4); c.rotate(-w * .3); c.translate(-16, 4); c.fillStyle = rad(c, 2, -12, 44, [0, rgba(mix(s, [255, 255, 255], .7))], [.3, rgba(mix(s, [255, 255, 255], .12))], [1, rgba(mix(s, [0, 0, 0], .42))]); c.beginPath(); c.moveTo(-32, 7); c.bezierCurveTo(-32, -28, 20, -30, 22, 2); c.quadraticCurveTo(-4, 13, -32, 7); c.fill(); c.strokeStyle = b1; c.lineWidth = 3.4; c.stroke(); c.fillStyle = b1; for (const [x, y] of [[-14, -6], [2, -11], [6, 1]]) { disc(c, x, y, 3.6); c.fill(); } c.restore();
        c.fillStyle = metal(c, 40); disc(c, 27, 4, 14); c.fill(); c.fillStyle = '#fffaf0'; disc(c, 31, 1, 7); c.fill(); c.fillStyle = '#0d0a10'; disc(c, 33, 1.4, 3.6); c.fill();
        c.strokeStyle = b1; c.lineWidth = 3.4; c.beginPath(); c.moveTo(31, -9); c.quadraticCurveTo(34, -22, 45, -25); c.stroke(); disc(c, 46, -25, 5); c.fillStyle = P.jewel; c.fill();
      });
    },
  };
}
