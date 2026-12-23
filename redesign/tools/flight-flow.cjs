// Plays Flight the way a person does: real presses, holds and lifts by mouse, touch and Space. Checks that a hold breaks
// walls, that a crash keeps you in the world you fell in, that the cards say the right things, and that the default arcade
// still works. Needs a served build whose flight.js exposes its sim as debug.S (add S to the debug object in a copy):
//   URL=http://localhost:4398/ PLAYWRIGHT=<path to playwright-core> node redesign/tools/flight-flow.cjs [outDir]
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), U = process.env.URL || 'http://localhost:4398/', out = process.argv[2];
let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++; };
(async () => {
  const b = await chromium.launch({ headless: true, channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  for (const how of (process.env.HOW || 'mouse,touch,space').split(',')) {
    const touch = how === 'touch', cx = await b.newContext({ viewport: touch ? { width: 390, height: 664 } : { width: 1440, height: 900 }, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch });
    const p = await cx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    const go = async q => { await p.goto(`${U}?${q}#playing`); await p.waitForFunction(() => window.arcade && window.arcade.world.debug.W, null, { timeout: 15000 }); await p.waitForTimeout(500); };
    await go('arcade=flight&fresh=1&world=notions');
    const q = await p.locator('#game').boundingBox(), cdp = await cx.newCDPSession(p); let x = q.x + q.width / 2, y = q.y + q.height / 2;
    const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const down = () => touch ? T('touchStart', [{ x, y }]) : how === 'mouse' ? p.mouse.down() : p.keyboard.down('Space');
    const up = () => touch ? T('touchEnd', []) : how === 'mouse' ? p.mouse.up() : p.keyboard.up('Space');
    const dbg = f => p.evaluate(`(()=>{const d=window.arcade.world.debug;return (${f})(d)})()`), mode = () => p.evaluate(() => window.arcade.mode);
    if (!touch) await p.mouse.move(x, y);
    await down(); await up(); await p.waitForTimeout(1200); y = touch ? 332 : 450; x = touch ? 195 : 720; if (!touch) await p.mouse.move(x, y);
    const text = id => p.evaluate(i => document.getElementById(i).textContent, id);
    ok(await mode() === 'ready', `${how}: opens on the ready card: "${await text('ghow')}" / "${await text('grbest')}"`);
    const fit = await p.evaluate(() => { const r = document.querySelector('.gready'), k = [...r.children].map(e => e.getBoundingClientRect()); return k.every(z => z.left >= 0 && z.right <= innerWidth && z.top >= 0 && z.bottom <= innerHeight); });
    ok(fit, `${how}: the ready card fits`);
    const room = await p.evaluate(() => { const c = document.getElementById('game').getBoundingClientRect(), d = window.arcade.world.debug, k = c.height / 1000; return Math.round(document.getElementById('ghow').getBoundingClientRect().top - (c.top + (d.y + 50) * k)); });
    ok(room > 0, `${how}: the words start ${room}px below the hero`);
    if (out) await p.screenshot({ path: `${out}/${how}-ready.png` });
    // fly with real presses, planned by the sim's own planner; hold once there's enough for a wall
    await down(); await up(); ok(await mode() === 'you', `${how}: a press starts the run`);
    let broke = 0, spent = false, held = 0, tries = 0, t0 = Date.now();
    while (Date.now() - t0 < 60000 && !spent) {
      const s = await dbg('d=>{const S=d.S,a=arcade.mode;return {m:a,tail:S.tail,burst:S.burst&&S.burst.k,best:S.bestBreak,tap:a==="you"&&!S.burst&&S.plan()}}');
      if (s.m === 'dead') { await p.waitForTimeout(1000); await p.evaluate(() => document.getElementById('gagain').click()); await p.waitForTimeout(500); await down(); await up(); tries++; continue; }
      if (s.tail >= 12 && !s.burst) { await down(); const h0 = Date.now(); let hit = 0; while (Date.now() - h0 < 4000) { const z = await dbg('d=>({b:d.S.burst&&d.S.burst.k,n:d.S.bestBreak,m:arcade.mode})'); if (z.b !== null && z.b !== undefined) held++; if (z.n) { hit = z.n; break; } if (z.m !== 'you') break; await p.waitForTimeout(16); } await up(); if (hit) { broke = hit; spent = true; } continue; }
      if (s.tap) { await down(); await up(); }
      await p.waitForTimeout(24);
    }
    ok(spent, `${how}: a real hold broke ${broke} wall(s), after ${tries} crash(es)`);
    if (out) await p.screenshot({ path: `${out}/${how}-broke.png` });
    await p.waitForTimeout(700); ok(await dbg('d=>!d.S.burst') || await mode() !== 'you', `${how}: letting go ends it`);
    // stop pressing: crash, card, same world
    await p.waitForFunction(() => window.arcade.mode === 'dead', null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1000); const lv = await dbg('d=>d.level');
    ok(await mode() === 'dead' && await p.evaluate(() => document.getElementById('gover').classList.contains('on')), `${how}: crash card: "${await text('gscore')}" "${await text('gbest')}"`);
    if (out) await p.screenshot({ path: `${out}/${how}-crash.png` });
    await p.evaluate(() => document.getElementById('gagain').click()); await p.waitForTimeout(500);
    ok(await dbg('d=>d.world') === 'notions' && await dbg('d=>d.level') === lv, `${how}: a retry stays in Notions`);
    ok(await dbg('d=>(d.open[d.level]||[]).length') === broke && await dbg('d=>d.S.gates.filter(q=>!q.j&&q.broken).length') > 0, `${how}: the wall it broke is still down: "${await text('grbest')}"`);
    const w0 = await dbg('d=>d.level'); await go('arcade=flight'); ok(await dbg('d=>d.level') === w0, `${how}: a reload keeps your place`);
    if (how !== 'touch') {
      // the default arcade is as it was
      await p.goto(`${U}#playing`); await p.waitForTimeout(900); const e = await p.evaluate(() => ({ arc: !!window.arcade, how: document.getElementById('ghow').textContent })); ok(!e.arc && /gaps/.test(e.how), `${how}: the default arcade loads no world: "${e.how}"`);
    }
    // the very first crash of a new game: it starts in Loom, at the start of the journey
    await go('arcade=flight&fresh=1&world=loom'); await p.evaluate(() => document.getElementById('game').click()); await p.waitForTimeout(900); await down(); await up();
    await p.waitForFunction(() => window.arcade.mode === 'dead', null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1200); const shown = await p.evaluate(() => document.getElementById('gover').classList.contains('on')); await p.evaluate(() => document.getElementById('gagain').click()); await p.waitForTimeout(500);
    ok(shown && await mode() === 'ready', `${how}: a crash in the first world shows the end card, and Again works`);
    if (how === 'mouse') {
      // crossing a world opens the next one: fly on autopilot into the second world, then fall
      await go('arcade=flight&fresh=1&pilot=1&world=loom'); await p.evaluate(() => document.getElementById('game').click()); await p.waitForTimeout(1000); await p.keyboard.press('Space');
      await p.waitForFunction(() => window.arcade.world.debug.j >= 1 && window.arcade.mode === 'you', null, { timeout: 90000 }); await p.evaluate(() => { const i = setInterval(() => { const S = window.arcade.world.debug.S; S.tail = 0; S.gates.forEach(q => { q.gap = 2; }); if (window.arcade.mode === 'dead') clearInterval(i); }, 8); }); await p.waitForFunction(() => window.arcade.mode === 'dead', null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1300);
      ok(await mode() === 'dead', 'crossed into the second world, then fell'); await p.evaluate(() => document.getElementById('gagain').click()); await p.waitForTimeout(500);
      ok(await dbg('d=>d.world') === 'notions', `a retry now starts there: ${await dbg('d=>d.world')}`); await go('arcade=flight&world=loom'); await p.evaluate(() => document.getElementById('game').click()); await p.waitForTimeout(900);
ok(await dbg('d=>d.S.gates[0].seed') === await (async () => { await p.evaluate(() => document.getElementById('gexit').click()); await p.waitForTimeout(800); return dbg('d=>d.S.gates[0].seed'); })(), 'the course is the same every try');
    }
    ok(!errs.length, `${how}: no page errors ${errs.join(' | ')}`); await cx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
