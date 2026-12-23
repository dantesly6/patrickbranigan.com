// Receipt. Law: black dots on thermal paper, one ink. It is being printed as you fly. The hero is a loose shirt button.
import { TAU, h01, rep, tile, fill, walls, disc, rr, lin, hero, hex, dither, clamp } from '../paint.js';
const PAL = [['#f7f3e8', '#1c1a1e', '#d8412f'], ['#ffe08a', '#2a2250', '#c22f5c'], ['#f9ccd9', '#3a1230', '#11707c']];
const ITEMS = [['1 SMALL CLOUD', '0.40'], ['2 SECOND THOUGHTS', '1.98'], ['1 WINDOW SEAT', '12.00'], ['3 LEFT TURNS', '0.03'], ['1 LAST WORD', '4.50'], ['12 GOOD REASONS', '0.00'], ['1 LUCKY SOCK', '3.25'], ['1 SHORTCUT', '9.99'], ['5 MORE MINUTES', '5.00'], ['1 OPEN QUESTION', '?.??'], ['2 HALVES', '1.00'], ['1 LONG STORY', '6.10']];
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', DOT = 4, FOOT = 938;
export default function make({ px }, v) {
  const [paper, ink, red] = PAL[v % 3], I = hex(ink), K = hex(paper), dots = (w, h, f) => dither(w, h, DOT, px, I, K, f);
  const text = (c, s, x, y, size, al = 'left', w = 600) => { c.font = `${w} ${size}px ${MONO}`; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
  // the sun is a ball of dots, dense on its far side
  const sun = dots(352, 352, (x, y) => { const dx = (x - 176) / 164, dy = (y - 176) / 164, r = dx * dx + dy * dy; if (r > 1) return -1; const n = Math.sqrt(1 - r), l = clamp(-.52 * dx - .62 * dy + .59 * n, 0, 1); return clamp(.8 - l * .92, .02, .86); });
  // clouds: a hard printed outline, shaded underneath
  const cloud = dots(704, 224, (x, y) => { let s = -99; for (const [cx, cy, r] of [[110, 150, 46], [180, 112, 66], [268, 92, 80], [352, 128, 58], [420, 154, 40], [560, 168, 34], [604, 150, 44], [650, 172, 28]]) s = Math.max(s, r - Math.hypot(x - cx, y - cy)); if (y > 184) s = Math.min(s, 188 - y); return s < 0 ? -1 : s < 5 ? 1 : clamp((y - 96) / 210, 0, .5); });
  // streets of buildings: roofs, tanks and lit windows, each block fading toward the pavement
  const street = (seed, H, lo, hi, dark, line) => {
    const B = []; for (let x = 0, i = 0; x < 1280; i++) { let w = 24 * Math.round((88 + h01(i, seed) * 104) / 24); if (1280 - x - w < 90) w = 1280 - x; B.push({ x, w, h: Math.round((lo + h01(i, seed + 1) * (hi - lo)) / 8) * 8, k: Math.floor(h01(i, seed + 2) * 5), i }); x += w; }
    return dots(1280, H, (x, y) => {
      const b = B.find(q => x < q.x + q.w), u = x - b.x, m = u - b.w / 2, up = H - y - b.h;
      if (up > 0) {
        if (b.k === 0) return up < 44 && Math.abs(m) < 24 ? (up > 34 || up > 12 && Math.abs(m) > 19 || up < 12 && Math.abs(m) % 18 > 12 ? line : up < 12 ? -1 : dark * .6) : up < 58 && up >= 44 && Math.abs(m) < 26 - (up - 44) * 1.7 ? line : -1;
        if (b.k === 1) return Math.abs(m) < 3 && up < 78 || up > 40 && up < 76 && up % 12 < 4 && Math.abs(m) < 6 + (up - 40) * .55 ? line : -1;
        if (b.k === 2) { const s = b.w * .32 - Math.abs(m) * .64 - up; return s > 0 ? (s < 6 ? line : dark * .8) : -1; }
        if (b.k === 3) { const s = b.w * .34 - Math.hypot(m, up); return s > 0 ? (s < 5 ? line : clamp(dark * (.7 + m / b.w), 0, 1)) : -1; }
        return -1;
      }
      if (up > -6 || u < 4) return line;
      // windows are solid ink or left blank, never half-toned, so the street stays legible at speed
      const n = Math.floor((b.w - 16) / 28), x0 = Math.round((b.w - n * 28 + 12) / 8) * 4, col = Math.floor((u - x0) / 28), row = Math.floor((-up - 20) / 36), wx = (u - x0) - col * 28, wy = (-up - 20) - row * 36;
      if (line === 1 && col >= 0 && col < n && row >= 0 && wx < 16 && wy < 20) return h01(b.i * 97 + col * 13 + row * 7, seed + 5) < .45 ? 1 : wx < 4 || wy < 4 || wx > 12 || wy > 16 ? 1 : 0;
      return clamp(dark * (1.1 - 1.05 * -up / b.h) + (u > b.w - 16 ? .16 : 0), 0, 1);
    });
  };
  const far = street(11, 520, 230, 430, .24, .5), near = street(31, 400, 130, 300, .3, 1);
  return {
    ink, shade: 'rgba(255,255,255,.75)', halo: paper, dust: [ink, paper, red],
    draw(c, V) {
      const { W, cam, t } = V;
      c.fillStyle = paper; c.fillRect(0, 0, W, 1000);
      c.drawImage(sun, W * .62 - (cam * .04) % 240 - 60, 150, 352, 352);
      rep(cam * .09, 820, W, (x, n) => c.drawImage(cloud, x + h01(n, 3) * 120, 90 + h01(n, 4) * 170, 704, 224), 1);
      rep(cam * .14, 1280, W, x => c.drawImage(far, x, FOOT - 520, 1280, 520)); rep(cam * .3, 1280, W, x => c.drawImage(near, x, FOOT - 400, 1280, 400));
      // the last line of the roll: what you've bought so far
      c.fillStyle = paper; c.fillRect(0, FOOT, W, 70); c.fillStyle = ink; rep(cam, 20, W, x => c.fillRect(x, FOOT, 12, 4));
      for (const gt of V.gates) { const it = ITEMS[Math.floor(h01(gt.seed, 2) * ITEMS.length)]; text(c, it[0], gt.sx + 62, 979, 25); text(c, it[1], gt.sx + 420, 979, 25, 'right'); if (gt.n % 10 === 0) text(c, '** WELCOME **', gt.sx - 240, 979, 25, 'center'); }
      walls(c, V, (gt, L, d) => {
        // a barcode: solid paper behind it, bars that run the length, digits by the lip
        c.fillStyle = paper; c.fillRect(-49, 8, 98, L); c.fillStyle = ink; c.fillRect(-41, 0, 7, L); c.fillRect(34, 0, 7, L);
        for (let x = -29, i = 0; x < 28; i++) { const b = 3 + Math.floor(h01(gt.seed, i) * 3) * 3.4; c.fillRect(x, 60, Math.min(b, 29 - x), L); x += b + 3.4 + Math.floor(h01(gt.seed, i + 40) * 3) * 2; }
        c.fillStyle = paper; c.fillRect(-55, -4, 110, 25); c.fillStyle = ink; c.fillRect(-50, 0, 100, 17);
        c.save(); c.scale(1, d); text(c, String(1000 + gt.n * 137 % 9000), 0, d < 0 ? -30 : 49, 26, 'center', 700); c.restore();
      });
      // a red stamp on each one you got past: the only second ink in the world
      for (const gt of V.gates) if (gt.passed && gt.sx > -140) { const low = gt.gy > 560, y = gt.gy + (low ? -1 : 1) * (gt.gap / 2 + 128); c.save(); c.translate(gt.sx, y); c.rotate(-.24 + h01(gt.seed, 3) * .16); c.fillStyle = paper; rr(c, -72, -34, 144, 68, 8); c.fill(); c.strokeStyle = c.fillStyle = red; c.lineWidth = 6; rr(c, -66, -28, 132, 56, 6); c.stroke(); text(c, 'PAID', 1, 16, 45, 'center', 800); c.restore(); }
      // the torn edge, and the print head on the right: below it the paper is still blank
      c.fillStyle = ink; c.beginPath(); c.moveTo(-10, -2); rep(cam, 26, W, x => { c.lineTo(x, 12); c.lineTo(x + 13, 1); }); c.lineTo(W + 40, -2); c.fill();
      const hx = W - 30, jy = ((t * 1.35) % 1) * 1120 - 60;
      c.fillStyle = paper; c.fillRect(hx - 46, jy, 60, 1010 - jy); c.fillStyle = ink; for (let y = jy - jy % 16 + 16; y < 1000; y += 16) c.fillRect(hx - 48, y, 4, 4);
      c.fillStyle = lin(c, hx - 26, 0, hx, 0, [0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.28)']); c.fillRect(hx - 26, 0, 26, 1000);
      c.fillStyle = lin(c, hx, 0, W, 0, [0, '#2a2830'], [.22, '#77737f'], [.5, '#45424c'], [1, '#1c1a20']); c.fillRect(hx, 0, 50, 1000);
      c.fillStyle = '#141217'; rr(c, hx - 52, jy - 34, 72, 68, 9); c.fill(); c.fillStyle = '#5a5664'; rr(c, hx - 46, jy - 28, 60, 9, 4); c.fill(); c.fillStyle = red; disc(c, hx - 38, jy + 18, 5.5); c.fill();
      hero(c, V, () => {
        // it flips over on each tap; the thread that held it on still trails from the holes
        const f = Math.cos(V.hero.tap * Math.PI * 2), k = Math.max(.2, Math.abs(f));
        c.strokeStyle = red; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (const s of [0, 1]) { c.moveTo(-4, s * 5); for (let i = 1; i < 9; i++) c.lineTo(-10 - i * (7.5 - s * 1.6), s * 6 + i * (1.2 + s * 1.8) + Math.sin(t * 9 - i * .8 + s * 2) * i * 1.1); } c.stroke();
        c.scale(1, k); c.fillStyle = paper; disc(c, 0, 3, 41); c.fill(); c.fillStyle = ink; disc(c, 0, 6 / k * (1 - k) + 3, 35); c.fill(); disc(c, 0, 0, 35); c.fill();
        c.fillStyle = paper; disc(c, 0, 0, 29); c.fill(); c.strokeStyle = ink; c.lineWidth = 3.4; disc(c, 0, 0, 20.5); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 25, .5, 1.6); c.stroke();
        c.fillStyle = ink; for (const [x, y] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) { disc(c, x, y, 5); c.fill(); } c.strokeStyle = red; c.lineWidth = 4.6; c.beginPath(); c.moveTo(-7, -7); c.lineTo(7, 7); c.moveTo(7, -7); c.lineTo(-7, 7); c.stroke();
      }, 1.3);
    },
  };
}
