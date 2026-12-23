// Flight's simulation: pure and deterministic. 120 ticks a second, lengths in units of 1/1000 of the screen height, so
// a phone and a desktop fly the same course. A run is { seed, pos, taps: [tick, ...] } and replays exactly. Only + - * /
// and integer hashing are used here (no Math.sin, no Math.random), so a replay matches across browsers.
import { rng } from '../kit.js';

export const HZ = 120, DT = 1 / HZ, H = 1000, R = 20, HW = 36, SPACE = 480, SPEED = 300;
export const GATES = 10, PER = 12;             // a world is 10 gaps, then a two-gap breather with the seam in its middle
export const X0 = 1000, BLEND = 330;           // the first gap; how far past a seam the handling takes to change over
const SEAM = GATES + .5, REST = PER - SEAM;

// Movement families. g gravity; J tap speed, taken over by share `snap`; Q extra lift per tap, let out over `tau` seconds;
// drag per second; fall multiplies gravity on the way down. Every rig falls from one tap to a crash in about 1.7 s.
export const RIGS = {
  thrust: { g: 960, J: 470, snap: 1, Q: 0, tau: .1, drag: 0, fall: 1 },
  pulse: { g: 1500, J: 340, snap: .85, Q: 480, tau: .09, drag: 1.7, fall: 1 },
  lift: { g: 1180, J: 130, snap: .5, Q: 760, tau: .26, drag: .6, fall: 1 },
  glide: { g: 1180, J: 520, snap: 1, Q: 0, tau: .1, drag: .15, fall: .66 },
  hop: { g: 1090, J: 520, snap: 1, Q: 0, tau: .1, drag: 0, fall: 1 },
  drift: { g: 940, J: 430, snap: .9, Q: 90, tau: .2, drag: .45, fall: 1 },
};
const KEYS = ['g', 'J', 'snap', 'Q', 'tau', 'drag', 'fall', 's'];
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

// which world of the run a place on the course is in, and where each seam sits
export const worldAt = x => Math.max(0, Math.floor(((x - X0) / SPACE + REST) / PER));
export const seamX = j => X0 + (j * PER + SEAM) * SPACE;     // the seam between world j and world j + 1

// openings that step up and down on a beat (world flag beat: true)
export const BEAT = 72, STEP = [0, 1, 0, -1], REACH = 42;
export function centre(gt, tick) {
  if (!gt.beat) return gt.gy;
  const p = tick + gt.phase * BEAT, n = Math.floor(p / BEAT), f = ease((p - n * BEAT) / 16);
  const a = STEP[(n + 3) & 3], b = STEP[n & 3];
  return gt.gy + REACH * (a + (b - a) * f);
}

// worlds(j) gives { rig, flip, beat } for the j-th world of this run
export function makeSim({ seed, worlds }) {
  const r = rng(seed), gates = [], rigs = [];
  let made = 0, prev = 500;
  const rig = j => rigs[j] || (rigs[j] = { ...RIGS[worlds(j).rig], s: worlds(j).flip ? -1 : 1 });
  const cur = { ...rig(0) };
  let curAt = 0;                                // cur holds world curAt's settled handling, or -1 while it blends
  function handling(x) {
    const j = worldAt(x), m = j ? ease((x - seamX(j - 1)) / BLEND) : 1;
    if (m >= 1) { if (curAt !== j) { Object.assign(cur, rig(j)); curAt = j; } return cur; }
    const a = rig(j - 1), b = rig(j); curAt = -1;
    for (const k of KEYS) cur[k] = a[k] + (b[k] - a[k]) * m;
    return cur;
  }
  function grow(x) {
    while (!gates.length || gates[gates.length - 1].x < x + 2600) {
      const n = made++, j = Math.floor(n / GATES), i = n % GATES;
      if (i === 0) prev = 500;
      const want = 290 + r() * 420, d = want - prev, gy = prev + (d > 250 ? 250 : d < -250 ? -250 : d); prev = gy;
      gates.push({ n, j, i, x: X0 + (j * PER + i) * SPACE, gy, gap: 350 - 60 * Math.min(1, n / 60), beat: !!worlds(j).beat, phase: Math.floor(r() * 4), seed: Math.floor(r() * 1e9), passed: false });
    }
    while (gates[0].x < x - 1600) gates.shift();
  }
  // one tick for a plain body { tick, x, y, vy, q }
  function advance(b, tap) {
    const p = handling(b.x);
    if (tap) { b.vy += (-p.J * p.s - b.vy) * p.snap; b.q += p.Q; }
    let out = b.q * DT / p.tau; if (out > b.q) out = b.q;
    b.q -= out; b.vy -= out * p.s;
    b.vy += p.g * p.s * (b.vy * p.s > 0 ? p.fall : 1) * DT;
    b.vy -= b.vy * p.drag * DT;
    b.y += b.vy * DT; b.x += SPEED * DT; b.tick++;
  }
  // the hero is a circle; the walls are plain rectangles with square corners, whatever the world draws there
  function touching(b, pad = 0) {
    const rr = R + pad;
    if (b.y < rr || b.y > H - rr) return true;
    for (const gt of gates) {
      let dx = gt.x - b.x; if (dx > HW + rr) break; if (dx < 0) dx = -dx; dx -= HW;
      if (dx >= rr) continue; if (dx < 0) dx = 0;
      const c = centre(gt, b.tick), up = b.y - (c - gt.gap / 2), dn = c + gt.gap / 2 - b.y;
      if (up <= 0 || dn <= 0 || dx * dx + up * up < rr * rr || dx * dx + dn * dn < rr * rr) return true;
    }
    return false;
  }
  const S = {
    tick: 0, x: 0, y: rig(0).s < 0 ? 550 : 450, vy: 0, q: 0, dead: false, score: 0, hash: 2166136261, taps: [], gates, handling, seed,
    get world() { return worldAt(S.x); },
    step(tap) {
      if (tap) S.taps.push(S.tick);
      advance(S, tap); grow(S.x);
      let pass = 0; const hit = touching(S);
      for (const gt of gates) { if (gt.x + HW >= S.x - R) break; if (!gt.passed) { gt.passed = true; pass++; S.score++; } }
      if (S.tick % 12 === 0 || hit || tap) S.hash = Math.imul(S.hash ^ Math.round(S.y * 1024) ^ S.score << 20, 16777619) >>> 0;
      return { pass, hit };
    },
    // the autopilot: a beam search over tap / don't tap, a little under two seconds ahead. It knows nothing about any rig.
    plan() {
      const D = 8, N = 28, WIDE = 22;
      let beam = [{ tick: S.tick, x: S.x, y: S.y, vy: S.vy, q: S.q, c: 0, first: false }];
      for (let n = 0; n < N; n++) {
        const next = [];
        for (const b of beam) for (const tap of [false, true]) {
          const o = { tick: b.tick, x: b.x, y: b.y, vy: b.vy, q: b.q, c: b.c + (tap ? 9 : 0), first: n ? b.first : tap };
          let ok = true;
          for (let i = 0; i < D; i++) { advance(o, tap && !i); if (i % 4 === 3 && touching(o, 6)) { ok = false; break; } }
          if (!ok) continue;
          const gt = gates.find(q => q.x + HW + R > o.x), aim = gt && gt.x - o.x < SPACE ? centre(gt, o.tick) : 500, d = o.y - aim;
          o.c += (d < 0 ? -d : d) * .05 * (gt && gt.x - o.x < 130 ? 2 : 1); next.push(o);
        }
        if (!next.length) return beam[0].first;
        next.sort((a, b) => a.c - b.c);
        // keep the beam varied: at most two paths in the same place at the same speed
        const seen = new Map(); beam = [];
        for (const o of next) { const k = Math.round(o.y / 14) * 1000 + Math.round(o.vy / 60), c = seen.get(k) || 0; if (c < 2) { seen.set(k, c + 1); beam.push(o); if (beam.length >= WIDE) break; } }
      }
      return beam[0].first;
    },
  };
  grow(0);
  return S;
}

// fly a recorded run again: the same seed, worlds and taps always end in the same hash
export function replay({ seed, worlds, taps, ticks }) {
  const s = makeSim({ seed, worlds }); let i = 0, hit = false;
  while (s.tick < ticks && !hit) { const tap = taps[i] === s.tick; if (tap) i++; hit = s.step(tap).hit; }
  return s;
}
