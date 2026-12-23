// Flight's simulation: pure and deterministic. 120 ticks a second, lengths in units of 1/1000 of the screen height, so
// a phone and a desktop fly the same course. A run is { seed, taps: [tick, ...], ups: [tick, ...] } and replays exactly.
// Only + - * / and integer hashing are used here (no Math.sin, no Math.random), so a replay matches across browsers.
//
// The loop: pieces hang along the course, the best ones close to the walls. What you catch trails behind you, and every COST
// of them is one more on the multiplier: carry 24 and a gap is worth 4. Hold the button and you let go of all of it: you fly
// straight and break a wall for every COST, the first worth 1, then 2, 3, 4, 5, times the multiplier you let go with.
// A world's course never changes between tries, and a wall you break stays broken, with a wall's worth of pieces where it
// stood. Crash and what you carried is lost. So carrying is for score, breaking is for getting through.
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

export const PICK = 46, COST = 8, FULL = 40;     // how near you catch a piece; pieces per wall broken; the most you can carry
export const HOLD = 20, CLEAR = 270, SAFE = 36;   // ticks of holding that start a break; open space it needs to end; grace after
export const FLOOR = 940, PULL = 760, LAMP = 190; // where a rolling hero's ground is; how hard a lamp pulls, and from how far
const ARCH = [16, -28, 16], REST_Y = [0, -46, -64, -46, 0, 40, 40, 0];

// worlds(j) gives { rig, flip, beat, play, level, seed, open } for the j-th world of this run. seed fixes that world's course;
// open lists the walls already broken there. play is the world's own rule:
//   lamp: a light hangs before each gap and pulls the hero toward it
//   roll: the tops of the walls, and the ground, are safe to land on, bounce off and roll along
export function makeSim({ seed, worlds }) {
  let r = null; const gates = [], bits = [], rigs = [], slots = new Map(), kinds = [];
  let made = 0, prev = 500, down = 0, held = false, safe = 0;
  const kind = j => kinds[j] || (kinds[j] = worlds(j));
  const rig = j => rigs[j] || (rigs[j] = { ...RIGS[kind(j).rig], s: kind(j).flip ? -1 : 1 });
  const slot = x => slots.get(Math.round((x - X0) / SPACE));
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
      const n = made++, j = Math.floor(n / GATES), i = n % GATES, K = kind(j), roll = K.play === 'roll', from = i ? prev : 500;
      if (!i) r = rng(K.seed || seed + j * 7919);
      const lo = roll ? 400 : 290, hi = roll ? 680 : 710, want = lo + r() * (hi - lo), d = want - from, gy = from + (d > 250 ? 250 : d < -250 ? -250 : d); prev = gy;
      // each world opens wide and closes in, and the whole journey tightens slowly
      const lvl = K.level || 0, gap = 366 - 5 * i - (lvl > 10 ? 40 : lvl * 4), hw = roll ? 44 + Math.floor(r() * 4) * 18 : HW;
      const gt = { n, j, i, x: X0 + (j * PER + i) * SPACE, gy, gap, hw, beat: !!K.beat, phase: Math.floor(r() * 4), seed: Math.floor(r() * 1e9), passed: false, broken: !!(K.open && K.open.includes(i)), lamp: null }; gt.open = gt.broken;
      gates.push(gt); slots.set(j * PER + i, gt);
      const side = r() < (roll ? .25 : .5) ? -1 : 1, up = r() < .5 ? -1 : 1, add = (x, y, own) => bits.push({ x, y, gt: own ? gt : null, got: false, gone: false, n: bits.n = (bits.n || 0) + 1 });
      if (K.play === 'lamp') { let y = (from + gy) / 2 + up * 120; y = y < 180 ? 180 : y > 820 ? 820 : y; gt.lamp = { x: gt.x - 240, y }; }
      // three on the way: under the lamp, or over a small hop
      for (let q = 0; q < 3; q++) { const x = gt.x - 240 + (q - 1) * 66; add(x, gt.lamp ? gt.lamp.y - up * (q === 1 ? 60 : 44) : from + (gy - from) * (x - gt.x + SPACE) / SPACE + ARCH[q]); }
      // three in the gap, close to one wall: the brave line
      if (!gt.open) for (let q = -1; q <= 1; q++) add(gt.x + q * (hw * .8 > 34 ? hw * .8 : 34), side * (gap / 2 - (roll && side > 0 ? 26 : 50)), true);
      // where a wall used to be, five in an easy arc: with the three before it, what the wall cost you
      else for (let q = 0; q < 5; q++) add(gt.x - 84 + q * 54, gy + 34 - 17 * q * (4 - q));
      // and a run of them through the open space at the end of a world
      if (i === GATES - 1) for (let q = 0; q < 8; q++) add(gt.x + 170 + q * 110, gy + (500 - gy) * q / 7 + REST_Y[q]);
    }
    while (gates[0].x < x - 1600) { const o = gates.shift(); slots.delete(o.j * PER + o.i); }
    while (bits.length && bits[0].x < x - 900) bits.shift();
  }
  // four in the open before the first gap, to show what they're for
  for (let q = 0; q < 4; q++) bits.push({ x: 330 + q * 80, y: (rig(0).s < 0 ? 550 : 450) + ARCH[q & 1] * rig(0).s, gt: null, got: false, gone: false, n: -q });
  const bitY = b => b.gt ? centre(b.gt, S.tick) + b.y : b.y;
  // one tick for a plain body { tick, x, y, vy, q, ground }. Returns how hard it landed, if it did
  function advance(b, tap) {
    const p = handling(b.x), j = worldAt(b.x), K = kind(j);
    if (tap) { b.vy += (-p.J * p.s - b.vy) * p.snap; b.q += p.Q; }
    let out = b.q * DT / p.tau; if (out > b.q) out = b.q;
    b.q -= out; b.vy -= out * p.s;
    b.vy += p.g * p.s * (b.vy * p.s > 0 ? p.fall : 1) * DT;
    b.vy -= b.vy * p.drag * DT;
    const lg = K.play === 'lamp' ? slot(b.x + 240) : null;
    if (lg && lg.lamp) { const dx = (b.x - lg.lamp.x) / LAMP, f = 1 - dx * dx; if (f > 0) { let q = (lg.lamp.y - b.y) / 120; q = q > 1 ? 1 : q < -1 ? -1 : q; b.vy += PULL * f * q * DT; } }
    b.y += b.vy * DT; b.x += SPEED * DT; b.tick++;
    let land = 0;
    if (K.play === 'roll') {
      let top = FLOOR - R; const gt = slot(b.x);
      if (gt && gt.j === j && !gt.broken) { const dx = b.x - gt.x, lip = gt.gy + gt.gap / 2; if ((dx < 0 ? -dx : dx) < gt.hw + R + 1 && b.y < lip - 2 && lip - R - .01 < top) top = lip - R - .01; }
      if (b.y >= top) { b.y = top; b.ground = true; if (b.vy > 170) { land = b.vy; b.vy *= -.3; } else if (b.vy > 0) b.vy = 0; } else b.ground = false;
      // the ground stops at the seam, so a low hero is thrown clear of it
      const to = worldAt(b.x); if (to !== j && kind(to).play !== 'roll') { b.ground = false; if (b.y > 640) b.vy = -640; }
    } else b.ground = false;
    return land;
  }
  // the hero is a circle; the walls are plain rectangles with square corners, whatever the world draws there
  function touching(b, pad = 0) {
    const rr = R + pad;
    if (b.y < rr || b.y > H - R) return true;
    for (const gt of gates) {
      let dx = gt.x - b.x; if (dx > gt.hw + rr) break; if (gt.broken) continue; if (dx < 0) dx = -dx; dx -= gt.hw;
      if (dx >= rr) continue; if (dx < 0) dx = 0;
      const c = centre(gt, b.tick), up = b.y - (c - gt.gap / 2), dn = c + gt.gap / 2 - b.y, rd = kind(gt.j).play === 'roll' ? R : rr;
      if (up <= 0 || dn <= 0 || dx * dx + up * up < rr * rr || dx * dx + dn * dn < rd * rd) return gt;
    }
    return false;
  }
  const S = {
    tick: 0, x: 0, y: rig(0).s < 0 ? 550 : 450, vy: 0, q: 0, ground: false, dead: false, score: 0, hash: 2166136261, taps: [], ups: [], gates, bits, bitY, handling, seed,
    tail: 0, get mult() { return 1 + Math.floor(S.tail / COST); }, chain: 0, bestChain: 0, bestBreak: 0, caught: 0, missed: 0, burst: null,
    get world() { return worldAt(S.x); },
    // tap: the button went down on this tick. hold: it is down now
    step(tap, hold = false) {
      if (tap) { S.taps.push(S.tick); down = S.tick; held = true; }
      if (held && !hold) { held = false; S.ups.push(S.tick); }
      const ev = { pass: 0, gap: 0, hit: false, got: 0, miss: 0, land: 0, start: false, end: null, smash: [] };
      const cross = (gt, m) => { gt.passed = true; ev.pass += m; ev.gap = m; S.score += m; }, smash = (gt, k, pts) => { gt.broken = gt.passed = true; S.score += pts; ev.pass += pts; ev.smash.push({ gt, k, pts }); };
      if (!S.burst && held && S.tail >= COST && S.tick - down >= HOLD) { S.burst = { k: 0, pts: 0, m: S.mult }; S.vy = S.q = 0; S.ground = false; ev.start = true; }
      if (S.burst) {
        const b = S.burst, dx = SPEED * (1.7 + .14 * b.k) * DT; S.x += dx; S.tick++;
        if (S.y < 140) S.y += 1.5; else if (S.y > 860) S.y -= 1.5;
        for (const gt of gates) {
          if (gt.x - gt.hw >= S.x + R) break; if (gt.passed) continue;
          if (gt.broken) { if (gt.x < S.x) cross(gt, b.m); continue; }
          if (S.tail < COST) continue;
          b.k++; b.pts += b.k * b.m; S.tail -= COST; smash(gt, b.k, b.k * b.m); if (b.k > S.bestBreak) S.bestBreak = b.k;
        }
        // it never drops you in front of a wall: it ends in the open space behind the last one it paid for. Let go before
        // you've met one and it costs nothing, so what you carry is also a way to race through what you've cleared
        const next = gates.find(q => !q.broken && !q.passed);
        if ((!held || S.tail < COST) && (!next || next.x - next.hw - S.x > CLEAR)) { ev.end = { k: b.k, pts: b.pts }; S.burst = null; safe = S.tick + SAFE; const p = handling(S.x); S.vy = -p.J * .45 * p.s; }
      } else ev.land = advance(S, tap);
      grow(S.x);
      if (!S.burst) {
        const at = touching(S);
        if (at && S.tick < safe) { if (at !== true) smash(at, 1, 1); } else if (at) ev.hit = true;
        for (const gt of gates) { if (gt.x + gt.hw >= S.x - R) break; if (!gt.passed) cross(gt, S.mult); }
      }
      for (const bt of bits) {
        const dx = bt.x - S.x; if (dx > PICK) break; if (bt.got || bt.gone) continue; const dy = bitY(bt) - S.y;
        if (dx * dx + dy * dy < PICK * PICK) { bt.got = true; ev.got++; S.caught++; if (S.tail < FULL) S.tail++; if (++S.chain > S.bestChain) S.bestChain = S.chain; }
        else if (dx < -PICK) { bt.gone = true; if (!S.burst) { S.missed++; if (S.chain > ev.miss) ev.miss = S.chain; S.chain = 0; } }
      }
      if (S.tick % 12 === 0 || ev.hit || tap || ev.start || ev.end) S.hash = Math.imul(S.hash ^ Math.round(S.y * 1024) ^ S.score << 20 ^ S.tail << 8, 16777619) >>> 0;
      return ev;
    },
    // the autopilot: a beam search over tap / don't tap, a little under two seconds ahead. It knows nothing about any rig.
    plan() {
      const D = 8, N = 28, WIDE = 22;
      let beam = [{ tick: S.tick, x: S.x, y: S.y, vy: S.vy, q: S.q, ground: S.ground, c: 0, first: false }];
      const near = bits.filter(b => !b.got && !b.gone && b.x < S.x + 640).map(b => ({ x: b.x, y: b.gt ? b.y : b.y, gt: b.gt }));
      for (let n = 0; n < N; n++) {
        const next = [];
        for (const b of beam) for (const tap of [false, true]) {
          const o = { tick: b.tick, x: b.x, y: b.y, vy: b.vy, q: b.q, ground: b.ground, c: b.c + (tap ? 9 : 0), first: n ? b.first : tap };
          let ok = true;
          for (let i = 0; i < D; i++) { advance(o, tap && !i); if (i % 4 === 3 && touching(o, 6)) { ok = false; break; } }
          if (!ok) continue;
          const gt = gates.find(q => !q.broken && q.x + q.hw + R > o.x), aim = gt && gt.x - o.x < SPACE ? centre(gt, o.tick) : 500, d = o.y - aim;
          o.c += (d < 0 ? -d : d) * .03 * (gt && gt.x - o.x < 130 ? 2 : 1);
          for (const q of near) if (q.x > b.x && q.x <= o.x) { const e = o.y - (q.gt ? centre(q.gt, o.tick) + q.y : q.y); if (e < 40 && e > -40) o.c -= 34; }
          next.push(o);
        }
        if (!next.length) return beam[0].first;
        next.sort((a, b) => a.c - b.c);
        // keep the beam varied: at most two paths in the same place at the same speed
        const seen = new Map(); beam = [];
        for (const o of next) { const k = Math.round(o.y / 14) * 1000 + Math.round(o.vy / 60), c = seen.get(k) || 0; if (c < 2) { seen.set(k, c + 1); beam.push(o); if (beam.length >= WIDE) break; } }
      }
      return beam[0].first;
    },
    // the whole button for the autopilot: fly, and spend once it carries `goal` pieces and a wall is coming up
    pilot(goal = 24) {
      if (S.burst) return { tap: false, hold: true };
      if (held && S.tick - down <= HOLD) return { tap: false, hold: S.tail >= goal };
      const gt = gates.find(q => !q.passed && !q.broken), d = gt ? gt.x - gt.hw - S.x : 0;
      if (S.tail >= goal && d > 130 && d < 300 && S.y > 260 && S.y < 740) return { tap: true, hold: true };
      return { tap: S.tick % 8 === 0 && S.plan(), hold: false };
    },
  };
  grow(0);
  return S;
}

// fly a recorded run again: the same seed, worlds and button presses always end in the same hash
export function replay({ seed, worlds, taps, ups = [], ticks }) {
  const s = makeSim({ seed, worlds }); let i = 0, u = 0, hold = false, hit = false;
  while (s.tick < ticks && !hit) { const tap = taps[i] === s.tick; if (tap) { i++; hold = true; } if (ups[u] === s.tick) { u++; hold = false; } hit = s.step(tap, hold).hit; }
  return s;
}
