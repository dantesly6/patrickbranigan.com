// How the loop pays out for different players, without a browser: node redesign/tools/flight-tune.mjs
// Each player is the autopilot made human: taps land late by a random amount, and some are missed. It can't say whether
// the game is fun. It says how often each kind of player gets something, and what spending early or late is worth.
import { makeSim, HZ, seamX } from '../../public/arcade/flight/sim.js';
import { rng } from '../../public/arcade/kit.js';
const WORLDS = { loom: { rig: 'glide', play: 'lamp' }, notions: { rig: 'hop', play: 'roll' }, plain: { rig: 'thrust' } };
const WHO = { 'first go': [16, .16], improving: [10, .07], good: [6, .02] }, RUNS = +process.argv[2] || 40;
function run(seed, W, [late, drop], goal) {
  const s = makeSim({ seed, worlds: j => ({ ...W, level: j }) }), r = rng(seed * 31 + 7), q = []; let hold = false, first = 0, b8 = 0, spent = [];
  while (s.x < seamX(3)) {
    const b = s.burst || hold ? { tap: false } : { tap: s.tick % 8 === 0 && s.plan() };
    if (b.tap && r() > drop) q.push(s.tick + Math.round(late * (r() + r()) / 1));
    let tap = q.length && q[0] <= s.tick; if (tap) q.shift();
    const gt = s.gates.find(g => !g.passed), d = gt.x - gt.hw - s.x;
    if (!s.burst && !hold && s.tail >= goal && d > 130 && d < 320) { tap = true; hold = true; q.length = 0; }
    const e = s.step(!!tap, hold); if (e.end) { spent.push(e.end.k); hold = false; }
    if (!b8 && s.tail >= 8) b8 = s.tick / HZ; if (e.start && !first) first = s.tick / HZ;
    if (e.hit) break;
  }
  return { sec: s.tick / HZ, score: s.score, world: s.world, got: s.caught, all: s.caught + s.missed, b8, first, spent, lost: s.tail };
}
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, med = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0;
for (const [wn, W] of Object.entries(WORLDS)) for (const [who, lv] of Object.entries(WHO)) {
  console.log(`\n${wn} · ${who}`);
  for (const goal of [99, 8, 24, 40]) {
    const R = Array.from({ length: RUNS }, (_, i) => run(i + 1, W, lv, goal)), k = R.flatMap(q => q.spent);
    console.log(`  ${goal === 99 ? 'never spends ' : `spends at ${String(goal).padEnd(3)}`} median run ${med(R.map(q => q.sec)).toFixed(0).padStart(3)} s  score ${mean(R.map(q => q.score)).toFixed(1).padStart(5)}  crossed a world ${String(Math.round(100 * mean(R.map(q => +(q.world > 0))))).padStart(3)}%  caught ${Math.round(100 * mean(R.map(q => q.got / Math.max(1, q.all))))}%  first wall's worth at ${med(R.filter(q => q.b8).map(q => q.b8)).toFixed(1)} s (${Math.round(100 * mean(R.map(q => +!!q.b8)))}% of runs)  walls a break ${mean(k).toFixed(1)}  lost ${mean(R.map(q => q.lost)).toFixed(0)}`);
  }
}
