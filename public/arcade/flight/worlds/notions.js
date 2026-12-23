// Notions. Law: black dots, white paper, one red thread. A city made of sewing things, and a loose button rolling
// through it. Red is only ever the thread and the beads on it: the button stitches the paper wherever it goes.
import { TAU, h01, rep, walls, disc, rr, hex, dither, clamp, round } from '../paint.js';
const PAL = [['#f7f3e8', '#1c1a1e', '#d8412f'], ['#17151b', '#f5f0e2', '#ff5b45'], ['#f2c53d', '#201a1c', '#c4212f']];
const DOT = 4, FLOOR = 940;
export default function make({ px }, v) {
  const [paper, ink, red] = PAL[v % 3], dark = v % 3 === 1, I = hex(ink), K = hex(paper);
  // line: ink on paper. body: the lit things (walls, moon, the button), which stay light with dark marks at night
  const line = (w, h, f) => dither(w, h, DOT, px, I, K, f), body = (w, h, f) => dark ? dither(w, h, DOT, px, K, I, f) : line(w, h, f);
  const face = dark ? ink : paper, mark = dark ? paper : ink;
  // the moon is a button: a ball of dots with a rim and four holes. Tones step in sixteenths, which keeps the screen even
  const moon = body(400, 400, (x, y) => {
    const dx = (x - 200) / 188, dy = (y - 200) / 188, r = Math.sqrt(dx * dx + dy * dy); if (r > 1) return -1; if (r > .965) return 1;
    for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) { const q = Math.hypot(dx - a, dy - b); if (q < .105) return 1; if (q < .15) return 0; }
    const l = -.55 * dx - .65 * dy, q = r > .8 ? .3 - l * .5 : r > .75 ? .4 + l * .7 : .22 - l * .3; return Math.round(clamp(q, 0, .5) * 16) / 16;
  });
  // streets of sewing things. Each part answers what a dot is: -1 nothing, 0 body, 1 line, 2 shade, 3 deep shade, 4 fine detail.
  // u: across, from the middle. q: up, from the part's own foot
  const spool = (u, q, h, half) => {
    const m = Math.abs(u); if (q < 16 || q >= h - 16) return m > half ? -1 : m > half - 4 || q < 4 || q >= h - 4 || (q >= 12 && q < h - 12) ? 1 : 0;
    const t = q / h * 2 - 1, e = half - 12 - 10 * t * t; return m > e ? -1 : m > e - 4 ? 1 : Math.floor((q + 8 * Math.sqrt(1 - (u / e) ** 2)) / 4) % 5 === 0 ? 4 : u > e * .42 ? 2 : 0;
  };
  const rim = (is, m, q) => !is(m + 4, q) || !is(m, q + 4) || !is(m, q - 4);
  const thimble = (u, q, h, half) => {
    const m = Math.abs(u), wide = q => half * (1 - .24 * q / h), is = (m, q) => { const top = h - q, r = wide(q), D = r * .62; return q > 0 && top > 0 && m < (q < 20 ? half : top < D ? r * Math.sqrt(1 - (1 - top / D) ** 2) : r); };
    if (!is(m, q)) return -1; if (rim(is, m, q) || (q >= 16 && q < 20)) return 1; if (q < 20) return 0;
    const row = Math.floor(q / 20), e = wide(q); return Math.floor(q / 4) % 5 > 2 && Math.floor((u + 4800 + (row & 1) * 12) / 4) % 6 < 2 && is(m + 12, q + 8) ? 4 : u > e * .42 ? 2 : 0;
  };
  const cushion = (u, q, h, half, i) => {                            // a fat tomato of cloth, sewn in lobes, stuck with pins
    const c0 = h / 2, m = Math.abs(u), d = (q - c0) / c0, is = (m, q) => (Math.abs(m) / half) ** 2.3 + Math.abs((q - c0) / c0) ** 2.3 < 1;
    if (is(m, q)) { const e = half * Math.sqrt(Math.max(0, 1 - d * d)); return rim(is, m, q) || (h - q < 16 && m < 26 - (h - q)) || (Math.abs(d) < .9 && (Math.abs(m - e * .28) < 2.1 || Math.abs(m - e * .7) < 2.1)) ? 1 : u > e * .4 ? 2 : 0; }
    for (let p = 0; p < 5; p++) { const a = (p - 2) * .33, L = c0 + 40 + h01(i * 9 + p, 5) * 40, sx = Math.sin(a), sy = Math.cos(a), hx = 4 * Math.round(sx * L / 4), hy = 4 * Math.round(sy * L / 4), al = u * sx + (q - c0) * sy; if (Math.hypot(u - hx, q - c0 - hy) < 10.5 || (al > 0 && al < L && Math.abs(u * sy - (q - c0) * sx) < 2.3)) return 1; }
    return -1;
  };
  const face4 = (u, q, r) => {                                      // a button on its edge, like a clock over a street
    const y = q - r, d = Math.hypot(u, y); if (d > r) return -1; if (d > r - 4 || Math.abs(d - r * .74) < 2.1) return 1; if (d > r * .74) return u - y > r * .5 ? 3 : 0;
    return Math.hypot(Math.abs(u) - r * .24, Math.abs(y) - r * .24) < r * .13 ? 1 : u - y > r * .62 ? 2 : 0;
  };
  const stack = (u, q, half, i) => { const n = Math.floor(q / 24), w = half - 4 - 8 * Math.floor(h01(n + i * 40, 7) * 3), m = Math.abs(u - 4 * Math.round((h01(n + i * 40, 8) - .5) * 4)), y = q % 24, end = y < 4 || y >= 20; return m > w - (end ? 6 : 0) ? -1 : end || m > w - 4 ? 1 : [0, 0, 2, 3][Math.floor(h01(n + i * 40, 9) * 4)]; };
  const needle = (u, q, h) => { const m = Math.abs(u + 2), top = h - q; return top < 0 ? -1 : top < 4 ? (m < 2 ? 1 : -1) : top < 36 ? (m > 6 || (m < 2 && top > 8 && top < 30) ? -1 : 1) : m < 2 ? 1 : -1; };
  const street = (seed, H, lo, hi, tone) => {
    const B = []; for (let x = 0, i = 0; x < 1280; i++) {
      let w = 8 * Math.round((112 + h01(i, seed) * 56) / 8); if (1280 - x - w < 104) w = 1280 - x; const k = (i * 2 + seed) % 5, half = w / 2 - 8, want = lo + h01(i, seed + 1) * (hi - lo), each = 8 * Math.round(w * .86 / 8), top = [0, 4 * Math.round(w * .27), 4 * Math.round(w * .15), 24 * Math.round(want * .55 / 24), half * 1.8][k];
      let n = Math.max(k ? 0 : 1, Math.round((want - top) / each)); while (n && n * each + top + [0, 0, 80, 130, 0][k] > H) n--; B.push({ x, w, k, i, half, each, top, foot: n * each }); x += w;
    }
    return line(1280, H, (x, y) => {
      const b = B.find(q => x < q.x + q.w), u = x - b.x - b.w / 2, up = H - y, q = up - b.foot;
      const z = q < 0 ? spool(u, up % b.each, b.each, b.half) : b.k === 1 ? thimble(u, q, b.top, b.half * .84) : b.k === 2 ? cushion(u, q, b.top, b.half, b.i) : b.k === 3 ? (q < b.top ? stack(u, q, b.half, b.i) : needle(u, q - b.top, 120)) : b.k === 4 ? face4(u, q, b.half * .9) : -1;
      return z < 0 ? -1 : tone[z];
    });
  };
  // far away only the shapes are left, cut out of one even screen of dots; close by they're drawn in line
  const far = street(17, 620, 280, 480, [.25, 0, .25, .25, .25]), near = street(53, 440, 130, 330, [0, 1, .125, .25, 1]);
  // the thread wound on a wall, in line alone: it thickens as it turns from the light, so the spool is round and never a grey
  const wound = [44, 62, 80, 98].map(hw => [96, 192].map(h => { const w = hw * 2 - 20; return body(w, h, (x, y) => {
    const u = x / w * 2 - 1, in_ = Math.min(x, w - x), e = Math.min(y, h - y), cut = e < 4 ? 8 : e < 8 ? 4 : 0; if (in_ < cut) return -1; if (in_ < cut + 4) return 1;
    return Math.floor((y + 9.5 * Math.sqrt(1 - u * u)) / 4) % 4 < (u < -.8 ? 2 : u < .1 ? 1 : u < .52 ? 2 : u < .84 ? 3 : 4) ? 1 : 0;
  }); }));
  // spools stacked from the lip: a flat wooden end, wound thread, the next end. Answers where one spool ends and the next begins
  function wall(c, gt, L) {
    const hw = gt.hw || 36, T = wound[clamp(Math.round((hw - 44) / 18), 0, 3)], tw = T[0].uw, cuts = [0];
    c.fillStyle = paper; c.fillRect(-hw - 9, -7, hw * 2 + 18, 31);
    for (let y = 0, i = 0; y < L; i++) {
      const two = Math.floor(h01(gt.seed, i) * 2), len = 96 + 96 * two;
      c.fillStyle = paper; for (const x of [-hw - 9, tw / 2]) c.fillRect(x, y - 7, hw + 9 - tw / 2, 38); c.fillRect(-tw / 2 - 8, y + 24, tw + 16, len); c.drawImage(T[two], -tw / 2, y + 23, tw, len + 2);
      c.fillStyle = ink; rr(c, -hw, y, hw * 2, 24, 5); c.fill(); c.fillStyle = paper; c.fillRect(-hw + 7, y + (i ? 11 : 7), hw * 2 - 14, i ? 3 : 4);
      y += 24 + len; cuts.push(y + 12);
    }
    return cuts;
  }
  return {
    ink, shade: dark ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.75)', halo: paper, dust: [ink, paper, red], chip: [ink, paper], piece: red, flare: ink, rush: ink, strand: ink, crisp: true, whole: true, mono: true, wall,
    hoop: [[15, paper], [7, ink]],
    // the window is a buttonhole: the button works round it in red blanket stitch, a stitch for each bead, until the hole is finished
    rim(c, V, r, n, turn) {
      const all = n >= 40, long = (i, big) => (big ? 34 : 19) + (all && !big ? 5 + 5 * Math.sin(V.t * 9 + i * Math.PI) : 0), run = (lw, col, dr) => { c.beginPath(); c.arc(0, 0, r + dr, turn - TAU / 4, turn - TAU / 4 + n * TAU / 40); c.lineWidth = lw; c.strokeStyle = col; c.stroke(); };
      c.lineCap = 'round'; round(c, r, n, turn, (i, on, w, big) => { c.fillStyle = paper; if (!on) { disc(c, 0, -17, 6.5); c.fill(); c.fillStyle = ink; disc(c, 0, -17, 3); c.fill(); return; } rr(c, -7.5, -long(i, big) - 8, 15, long(i, big) + 8, 7); c.fill(); });
      run(14, paper, 1); run(6, red, 1); round(c, r, n, turn, (i, on, w, big) => { if (!on) return; c.strokeStyle = red; c.lineWidth = big ? 6.5 : 4.6; c.beginPath(); c.moveTo(0, -1); c.lineTo(0, -long(i, big)); c.stroke(); });
    },
    // a red glass bead; a big one is fluted, and worth a wall
    bit(c, r, big) { c.fillStyle = paper; disc(c, 0, 0, r * 1.55); c.fill(); c.fillStyle = ink; disc(c, 0, 0, r * 1.26); c.fill(); c.fillStyle = red; disc(c, 0, 0, r * .98); c.fill(); if (big) { c.strokeStyle = face; c.lineWidth = r * .17; c.beginPath(); c.ellipse(0, 0, r * .4, r * .9, 0, 0, TAU); c.stroke(); } else { c.fillStyle = face; disc(c, -r * .32, -r * .36, r * .26); c.fill(); } },
    draw(c, V) {
      const { W, cam, t, X } = V, H = V.hero;
      c.fillStyle = paper; c.fillRect(0, 0, W, 1000);
      c.drawImage(moon, W * .6 - (cam * .035) % 260 - 60, 236, 400, 400);
      rep(cam * .13, 1280, W, x => c.drawImage(far, x, FLOOR - 620, 1280, 620)); rep(cam * .3, 1280, W, x => c.drawImage(near, x, FLOOR - 440, 1280, 440));
      // the ground is a tape measure
      c.fillStyle = paper; c.fillRect(0, FLOOR, W, 70); c.fillStyle = ink; c.fillRect(0, FLOOR, W, 6);
      rep(cam, 16, W, (x, n) => c.fillRect(x, FLOOR + 6, 3, n % 5 ? 10 : 20));
      // the cloth's cut edge along the top
      c.beginPath(); c.moveTo(-10, -2); rep(cam, 30, W, x => { c.lineTo(x, 15); c.lineTo(x + 15, 1); }); c.lineTo(W + 40, -2); c.fill();
      walls(c, V, (gt, L) => wall(c, gt, L));
      // the seam it has sewn: long red stitches along the way it came
      const sewn = V.trail.filter(p => p.sx < X - V.tail);
      if (sewn.length > 2) { c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (!V.tail) c.moveTo(X - 8, H.y); sewn.forEach(p => c.lineTo(p.sx, p.y)); c.strokeStyle = paper; c.lineWidth = 12; c.stroke(); c.strokeStyle = red; c.lineWidth = 5.5; c.setLineDash([22, 15]); c.lineDashOffset = -((cam + X) % 37); c.stroke(); c.setLineDash([]); }
      // the button: it rolls on its edge along the ground, and flips like a coin when it hops
      c.save(); c.translate(X, H.y - 11 + (H.dead ? 8 : 0));
      const f = H.ground ? 1 : Math.cos(H.tap * Math.PI * 2), k = Math.max(.24, Math.abs(f)), sq = H.burst || 0; c.rotate(H.a * .8 + H.spin); c.scale(1 + sq * .3, k * (1 - sq * .18));
      c.fillStyle = paper; disc(c, 0, 0, 38); c.fill(); c.fillStyle = ink; disc(c, 0, (1 - k) * 9, 32); c.fill(); disc(c, 0, 0, 32); c.fill(); c.fillStyle = face; disc(c, 0, 0, 25.5); c.fill();
      c.rotate(H.roll); c.strokeStyle = mark; c.lineWidth = 3.4; disc(c, 0, 0, 19); c.stroke(); if (dark) { c.lineWidth = 2; disc(c, 0, 0, 28); c.stroke(); }
      c.strokeStyle = red; c.lineCap = 'round'; c.lineWidth = 5.4; c.beginPath(); c.moveTo(-6.6, -6.6); c.lineTo(6.6, 6.6); c.moveTo(6.6, -6.6); c.lineTo(-6.6, 6.6); c.stroke(); c.fillStyle = mark; for (const [x, y] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) { disc(c, x, y, 4.2); c.fill(); }
      c.restore();
    },
  };
}
