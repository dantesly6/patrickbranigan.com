// Drawing helpers for the code-drawn worlds. Everything is in units of 1/1000 of the screen height.
import { TAU, clamp, lerp, smooth, noise1, hex, mix, rgba } from '../kit.js';
export { TAU, clamp, lerp, smooth, noise1, hex, mix, rgba };

// a repeatable number in 0..1 for the n-th thing
export function h01(n, k = 0) { let a = Math.imul(n | 0, 374761393) + Math.imul(k | 0, 668265263) | 0; a = Math.imul(a ^ a >>> 13, 1274126177); return ((a ^ a >>> 16) >>> 0) / 4294967296; }
// things repeated every `per` units along a layer that has scrolled `off`: f(x, n)
export function rep(off, per, W, f, pad = 1) { const a = Math.floor(off / per) - pad, b = Math.ceil((off + W) / per) + pad; for (let n = a; n <= b; n++) f(n * per - off, n); }
// a cached drawing; px = device pixels per unit
export function tile(w, h, px, draw) {
  const el = document.createElement('canvas'); el.width = Math.max(1, Math.ceil(w * px)); el.height = Math.max(1, Math.ceil(h * px));
  const c = el.getContext('2d'); c.scale(el.width / w, el.height / h); draw(c); el.uw = w; el.uh = h; return el;
}
// a repeating fill from a tile, sized in units. It repeats from the current origin, so translate with a moving layer first
export function fill(c, t) { if (t.pat) return t.pat; const p = t.pat = c.createPattern(t, 'repeat'); p.setTransform(new DOMMatrix([t.uw / t.width, 0, 0, t.uh / t.height, 0, 0])); return p; }
// both walls of every visible gate, drawn as if each grows downward from its lip: f(gate, length, dir) with the lip at (0, 0)
export function walls(c, V, f) {
  for (const gt of V.gates) {
    if (gt.sx < -170 || gt.sx > V.W + 170) continue;
    for (const d of [-1, 1]) { const lip = gt.gy + d * gt.gap / 2; c.save(); c.translate(gt.sx, lip); c.scale(1, d); f(gt, (d < 0 ? lip : 1000 - lip) + 40, d); c.restore(); }
  }
}
export function lin(c, x0, y0, x1, y1, ...stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; }
export function rad(c, x, y, r, ...stops) { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; }
export function glow(px, rgb) { return tile(128, 128, px, c => { c.fillStyle = rad(c, 64, 64, 64, [0, rgba(rgb, 1)], [.25, rgba(rgb, .45)], [.6, rgba(rgb, .1)], [1, rgba(rgb, 0)]); c.fillRect(0, 0, 128, 128); }); }
export const spot = (c, t, x, y, r, a = 1) => { c.globalAlpha = a; c.drawImage(t, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
export function poly(c, pts, close = true) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); }
export function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
// the path the hero has flown, newest first, as screen points
export function trail(c, V, x0 = 0, sway = 0) { c.beginPath(); V.trail.forEach((p, i) => { const y = p.y + sway * Math.sin(V.t * 5 - i * .5) * Math.min(1, i / 10); i ? c.lineTo(p.sx, y) : c.moveTo(p.sx - x0, y); }); }
// run f in the hero's frame: origin at its centre, tilted with its speed
export function hero(c, V, f, tilt = 1) { c.save(); c.translate(V.X, V.hero.y); c.rotate(V.hero.a * tilt + V.hero.spin); f(); c.restore(); }
// the window's rim: forty places round it, one filled for every piece carried, from the top. f(i, on, w, big) draws one, standing
// on the rim with outward up and w units of room; every eighth is big, because it's worth a wall
export function round(c, r, n, turn, f) { const z = clamp(r * TAU / 1200, .8, 1.7), w = r * TAU / 40 / z; for (let i = 0; i < 40; i++) { c.save(); c.rotate(turn + (i + .5) * TAU / 40); c.translate(0, -r); c.scale(z, z); f(i, i < n, w, i % 8 === 7); c.restore(); } }
// a drawing made only of square dots of one ink: f(x, y) gives how dark each dot is, 0..1, or -1 for no paper there at all.
// Keep w a multiple of 8 cells and neighbouring tiles meet without a join.
const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
export function dither(w, h, cell, px, ink, paper, f) {
  const nx = Math.round(w / cell), ny = Math.round(h / cell), s = document.createElement('canvas'); s.width = nx; s.height = ny;
  const g = s.getContext('2d'), im = g.createImageData(nx, ny), d = im.data;
  for (let y = 0, p = 0; y < ny; y++) for (let x = 0; x < nx; x++, p += 4) { const q = f((x + .5) * cell, (y + .5) * cell); if (q < 0) continue; const col = q * 64 > B8[(y & 7) * 8 + (x & 7)] + .5 ? ink : paper; d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; d[p + 3] = 255; }
  g.putImageData(im, 0, 0);
  return tile(w, h, px, c => { c.imageSmoothingEnabled = false; c.drawImage(s, 0, 0, w, h); });
}
