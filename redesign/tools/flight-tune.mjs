// How the loop pays out for different players, without a browser: node redesign/tools/flight-tune.mjs [players]
// Each player is the autopilot made human: taps land late by a random amount, and some are missed. They try one world again
// and again until they cross it, and the walls they break stay broken. It can't say whether the game is fun. It says how many
// tries a world takes, and what spending early or late is worth.
import { makeSim, HZ, seamX } from '../../public/arcade/flight/sim.js';
import { rng } from '../../public/arcade/kit.js';
const WORLDS = { loom: { rig: 'glide', play: 'lamp' }, notions: { rig: 'hop', play: 'roll' }, plain: { rig: 'thrust' } };
const WHO = { 'first go': [16, .16], improving: [10, .07], good: [6, .02] }, RUNS = +process.argv[2] || 16, LEVELS = (process.env.LEVELS || '0,10').split(',').map(Number), CAP = 25;
function run(seed, course, K, [late, drop], goal) {
  const s = makeSim({ seed, worlds: j => j ? { ...K, level: K.level + j, seed: course + j } : { ...K, seed: course } }), r = rng(seed * 31 + 7), q = []; let hold = false, broke = [];
  while (s.x < seamX(0)) {
    const b = s.burst || hold ? { tap: false } : { tap: s.tick % 8 === 0 && s.plan() };
    if (b.tap && r() > drop) q.push(s.tick + Math.round(late * (r() + r())));
    let tap = q.length && q[0] <= s.tick; if (tap) q.shift();
    const gt = s.gates.find(g => !g.passed && !g.broken), d = gt ? gt.x - gt.hw - s.x : 0;
    if (!s.burst && !hold && s.tail >= goal && d > 130 && d < 320) { tap = true; hold = true; q.length = 0; }
    const e = s.step(!!tap, hold); if (e.end) hold = false; for (const g of e.smash) if (!g.gt.j) broke.push(g.gt.i);
    if (e.hit) break;
  }
  return { sec: s.tick / HZ, score: s.score, crossed: s.x >= seamX(0), broke };
}
const med = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0;
for (const [wn, W] of Object.entries(WORLDS)) for (const level of LEVELS) for (const [who, lv] of Object.entries(WHO)) {
  console.log(`\n${wn}, world ${level + 1} of the journey · ${who}`);
  for (const goal of [99, 8, 24, 40]) {
    const T = Array.from({ length: RUNS }, (_, p) => {
      const open = [], sc = []; let n = 0, sec = 0, first = 0, done = false;
      while (n < CAP && !done) { const q = run(1000 * p + n + 1, 77 + p * 101, { ...W, level, open: [...open] }, lv, goal); n++; sec += q.sec; sc.push(q.score); if (n === 1) first = q.sec; open.push(...q.broke); done = q.crossed; }
      return { n, sec, first, done, open: open.length, best: Math.max(...sc) };
    });
    console.log(`  ${goal === 99 ? 'never breaks ' : `breaks at ${String(goal).padEnd(3)}`} crossed ${String(Math.round(100 * T.filter(q => q.done).length / RUNS)).padStart(3)}%  tries ${String(med(T.map(q => q.n))).padStart(2)}  (most ${String(Math.max(...T.map(q => q.n))).padStart(2)})  time ${med(T.map(q => q.sec)).toFixed(0).padStart(3)} s  first try ${med(T.map(q => q.first)).toFixed(0).padStart(2)} s  walls down ${med(T.map(q => q.open))}  best score ${med(T.map(q => q.best))}`);
  }
}
