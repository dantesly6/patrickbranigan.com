// Checks Flight's simulation without a browser: node redesign/tools/flight-test.mjs
import { makeSim, replay, RIGS, HZ, GATES, worldAt, seamX, X0, SPACE } from '../../public/arcade/flight/sim.js';
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const names = Object.keys(RIGS);
for (const rig of names) for (const flip of [false, true]) {
  const s = makeSim({ seed: 1, worlds: () => ({ rig, flip }) }); const y0 = s.y; let top = 0, hit = false;
  // no walls in reach before X0, so this is a clean fall
  s.step(true); while (!hit && s.x < X0 - 100) { hit = s.step(false).hit; top = Math.max(top, (flip ? s.y - y0 : y0 - s.y)); }
  const sec = s.tick / HZ; ok(hit && sec >= 1.5 && sec <= 1.9, `${rig}${flip ? ' flipped' : ''}: one tap to crash ${sec.toFixed(2)} s, rises ${top.toFixed(0)}`);
}
const mixed = j => ({ rig: names[j % names.length], flip: j % 4 === 3, beat: j % 3 === 2 });
let far = [], ms = 0, plans = 0, same = 0;
for (let seed = 1; seed <= 12; seed++) {
  const s = makeSim({ seed, worlds: mixed }); let hit = false;
  while (!hit && s.score < 120) { let tap = false; if (s.tick % 8 === 0) { const t = performance.now(); tap = s.plan(); ms += performance.now() - t; plans++; } hit = s.step(tap).hit; }
  far.push(s.score);
  const again = replay({ seed, worlds: mixed, taps: s.taps, ticks: s.tick });
  if (again.hash === s.hash && again.score === s.score) same++;
}
ok(same === 12, `${same} of 12 runs replay to the same hash`); ok(far.every(n => n >= 120), `autopilot clears 120 gaps on every seed: ${far.join(' ')}`);
console.log(`     autopilot plan ${(ms / plans).toFixed(2)} ms`);
ok(worldAt(seamX(0) - 1) === 0 && worldAt(seamX(0) + 1) === 1 && worldAt(seamX(5) + 1) === 6, 'seams split the worlds');
process.exit(bad ? 1 : 0);
