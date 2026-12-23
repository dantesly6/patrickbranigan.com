// Checks Flight's simulation without a browser: node redesign/tools/flight-test.mjs
import { makeSim, replay, RIGS, HZ, R, worldAt, seamX, X0, COST } from '../../public/arcade/flight/sim.js';
import { SHEETS } from '../../public/arcade/flight/sheets.js';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const names = Object.keys(RIGS);
for (const rig of names) for (const flip of [false, true]) {
  const s = makeSim({ seed: 1, worlds: () => ({ rig, flip }) }); const y0 = s.y; let top = 0, hit = false;
  // no walls in reach before X0, so this is a clean fall
  s.step(true); while (!hit && s.x < X0 - 100) { hit = s.step(false).hit; top = Math.max(top, (flip ? s.y - y0 : y0 - s.y)); }
  const sec = s.tick / HZ; ok(hit && sec >= 1.5 && sec <= 1.9, `${rig}${flip ? ' flipped' : ''}: one tap to crash ${sec.toFixed(2)} s, rises ${top.toFixed(0)}`);
}
const mixed = j => ({ ...SHEETS[j % SHEETS.length], level: j });
let far = [], ms = 0, plans = 0, same = 0, breaks = 0, five = 0, row = 0, bitsGot = 0, bitsAll = 0, safeEnds = true;
for (let seed = 1; seed <= 24; seed++) {
  const s = makeSim({ seed, worlds: mixed }); let hit = false, gone = 0, lastEnd = -1;
  while (!hit && s.x < seamX(9)) { const t = performance.now(), b = s.pilot(seed % 2 ? 40 : 16); ms += performance.now() - t; plans++; const e = s.step(b.tap, b.hold); hit = e.hit; if (e.end) { breaks++; if (e.end.k >= 5) five++; lastEnd = s.tick; } if (hit && s.tick - lastEnd < 120) safeEnds = false; }
  far.push(s.world + (hit ? 0 : 1)); row = Math.max(row, s.bestChain); bitsGot += s.caught; bitsAll += s.caught + s.missed;
  const again = replay({ seed, worlds: mixed, taps: s.taps, ups: s.ups, ticks: s.tick });
  if (again.hash === s.hash && again.score === s.score) same++;
}
ok(same === 24, `${same} of 24 runs replay to the same hash, breaks included`); const all = far.filter(n => n >= 9).length; ok(all >= 21, `autopilot crosses ten worlds in one go on ${all} of 24 seeds: ${far.join(' ')}`);
ok(five > 0 && row >= 30, `every goal can be reached: ${breaks} breaks, ${five} of five walls or more, longest row ${row}`);
ok(safeEnds, 'no crash within a second of a break ending');
console.log(`     autopilot catches ${(100 * bitsGot / bitsAll).toFixed(0)}% of the pieces, ${(ms / plans).toFixed(2)} ms a tick`);
{ // a rolling hero that never taps comes to rest on the ground and only a wall's face stops it
  const s = makeSim({ seed: 3, worlds: () => ({ rig: 'hop', play: 'roll' }) }); let hit = false; while (!hit && s.x < 5000) hit = s.step(false).hit;
  const gt = s.gates.find(q => q.x + q.hw + R >= s.x); ok(hit && s.y > gt.gy + gt.gap / 2 - 2, `rolling along the ground ends at a wall's face (x ${s.x.toFixed(0)})`); }
{ // a world's course belongs to the world, not the run, and doesn't change when walls come down
  const W = open => j => ({ rig: 'hop', level: 2, seed: 500 + j, open: j ? [] : open }), lay = s => s.gates.map(q => [q.i, q.gy, q.gap, q.hw].join()).join(' ');
  const a = makeSim({ seed: 1, worlds: W([]) }), b = makeSim({ seed: 99, worlds: W([0, 2]) }); ok(lay(a) === lay(b), 'the same world has the same course every try, walls down or not');
  const own = (s, i) => s.bits.filter(q => q.x > X0 + (i - .75) * 480 && q.x < X0 + (i + .35) * 480).length; ok(own(b, 2) === COST && own(a, 2) === 6, `a broken wall leaves ${own(b, 2)} pieces, what it cost; a standing one has ${own(a, 2)}`);
  // holding with nothing standing ahead is a free dash; meeting a wall costs one bead and pays the multiplier
  const c = makeSim({ seed: 1, worlds: W([0, 1, 2, 3, 4]) }); c.tail = 24; let paid = 0, pass = 0; c.step(true, true); while (c.x < X0 + 4.4 * 480) { const e = c.step(false, true); pass += e.pass; } const kept = c.tail; while (!paid) for (const q of c.step(false, true).smash) paid = q.pts;
  ok(kept >= 24 && pass === 20 && paid === 4 || kept > 24 && paid >= 4, `racing through five cleared gaps keeps all ${kept} pieces and pays ${pass}; the first wall after pays ${paid}`); }
ok(worldAt(seamX(0) - 1) === 0 && worldAt(seamX(0) + 1) === 1 && worldAt(seamX(5) + 1) === 6, 'seams split the worlds');
process.exit(bad ? 1 : 0);
