// Makes the link-preview image (public/og.png, 1200x630 at 2x) from the real Now page: the name at rest, daytime, Sherbet.
//
// Run (dev server up):  PLAYWRIGHT=~/.npm/_npx/<hash>/node_modules/playwright node redesign/tools/og.cjs
// Reduced motion snaps the letters home, so the frame is the name at rest, never mid-fidget or mid-word.
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const URL = (process.env.URL || 'http://localhost:4321/') + '?hour=14#now';
const out = path.resolve('public/og.png');

(async () => {
  const cache = path.join(require('os').homedir(), 'Library/Caches/ms-playwright');
  const found = fs.existsSync(cache) ? fs.readdirSync(cache).filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse()
    .map(d => path.join(cache, d, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')).find(f => fs.existsSync(f)) : undefined;
  const b = await chromium.launch(process.env.CHROME || found ? { executablePath: process.env.CHROME || found } : {});
  const p = await (await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(3500);
  await p.screenshot({ path: out });
  console.log(out, errs.length ? errs : 'no page errors');
  await b.close();
})();
