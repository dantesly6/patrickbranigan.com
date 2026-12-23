// Plays Flight in a real browser: screenshots every world, checks for errors, times the frames, and checks that a run
// flown in the browser replays to the same hash. Needs a served build:
//   URL=http://localhost:4399/ PLAYWRIGHT=<path to playwright-core> node redesign/tools/flight-shots.cjs <outDir>
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const out = path.resolve(process.argv[2] || 'redesign/shots'), URL_ = process.env.URL || 'http://localhost:4321/';
const WORLDS = (process.env.WORLDS || 'loom,notions,trench,press,vespers,kiln,escapement,draft').split(',');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ headless: true, channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const errs = [], rows = []; let replayOk = 0, replayN = 0;
  for (const [w, h, tag, touch] of [[1440, 900, 'desktop', false], [390, 664, 'phone', true]]) {
    const cx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch });
    for (const id of WORLDS) {
      const p = await cx.newPage(); p.on('pageerror', e => errs.push(`${tag} ${id}: ${e.message}`)); p.on('console', m => { if (m.type() === 'warning' && /flight|arcade/.test(m.text())) errs.push(`${tag} ${id}: ${m.text()}`); });
      await p.goto(`${URL_}?arcade=flight&fresh=1&pilot=1&world=${id}#playing`); await p.waitForFunction(() => window.arcade && window.arcade.world.debug.W, null, { timeout: 15000 }); await p.waitForTimeout(700);
      const box = await p.locator('#game').boundingBox(); touch ? await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2) : await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await p.waitForTimeout(1300); await p.screenshot({ path: `${out}/${tag}-${id}-1ready.png` });
      await p.keyboard.press('Space'); await p.waitForTimeout(300);
      if (await p.evaluate(() => window.arcade.mode) !== 'you') errs.push(`${tag} ${id}: run did not start`);
      const fr = await p.evaluate(() => new Promise(r => { const a = []; let l = 0; const f = n => { if (l) a.push(n - l); l = n; a.length < 300 ? requestAnimationFrame(f) : r(a); }; requestAnimationFrame(f); }));
      fr.sort((x, y) => x - y); await p.screenshot({ path: `${out}/${tag}-${id}-2play.png` });
      const paint = await p.evaluate(() => { const W = window.arcade.world, a = performance.now(); for (let i = 0; i < 30; i++) W.draw('you', 3, 3); return (performance.now() - a) / 30; });
      const shot = async (n, f, ms) => { const ok = await p.waitForFunction(f, null, { timeout: ms, polling: 16 }).then(() => 1, () => 0); if (ok) await p.screenshot({ path: `${out}/${tag}-${id}-${n}.png` }); else errs.push(`${tag} ${id}: never reached ${n}`); };
      let heavy = [0]; if (process.env.SEAM !== '0') { await shot('3carry', () => window.arcade.world.debug.tail >= 26, 60000); heavy = await p.evaluate(() => new Promise(r => { const a = []; let l = 0; const f = n => { const d = window.arcade.world.debug; if (l && d.lens > 250) a.push(n - l); l = n; a.length < 120 && window.arcade.mode === 'you' ? requestAnimationFrame(f) : r(a.sort((x, y) => x - y)); }; requestAnimationFrame(f); })); await shot('4break', () => window.arcade.world.debug.burst >= 2, 60000); await shot('5seam', () => { const d = window.arcade.world.debug; const q = ((d.x - 1000) / 480) % 12; return q > 8.6 && q < 10.4; }, 60000); }
      const run = await p.evaluate(() => { const d = window.arcade.world.debug; return { seed: d.seed, taps: [...d.taps], ups: [...d.ups], route: d.route, tick: d.tick, hash: d.hash, score: d.score, mode: window.arcade.mode, built: d.built }; });
      const same = await p.evaluate(async r => { const { replay } = await import('/arcade/flight/sim.js'); return replay({ seed: r.seed, worlds: j => r.route[j], taps: r.taps, ups: r.ups, ticks: r.tick }).hash === r.hash; }, { ...run, id });
      replayN++; if (same) replayOk++; else errs.push(`${tag} ${id}: replay differs`);
      rows.push(`${tag.padEnd(8)}${id.padEnd(12)} frame p50 ${fr[150].toFixed(1)} p99 ${fr[296].toFixed(1)} ms   window open p50 ${heavy[heavy.length >> 1].toFixed(1)} p99 ${heavy[Math.floor(heavy.length * .99)].toFixed(1)}   draw calls ${paint.toFixed(1)} ms   score ${run.score} ${run.mode}   built ${run.built.map(x => x.join(' ')).join(', ')}`);
      await p.close();
    }
    await cx.close();
  }
  await b.close(); console.log(rows.join('\n')); console.log(`replays matching: ${replayOk}/${replayN}`); console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no page errors');
})();
