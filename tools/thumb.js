// Make a thumbnail for a game: node tools/thumb.js games/<slug> [--click "#startBtn"] [--keys ArrowUp] [--wait 1500] [--selector ".stage"]
// Writes games/<slug>/thumb.jpg (the game area mid-play) for the collection page.
const path = require('path');
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const dir = path.resolve(args[0] || '.');
const opt = (name, def) => { const i = args.indexOf('--' + name); return i > -1 ? args[i + 1] : def; };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 1100 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto('file://' + path.join(dir, 'index.html'));
  await page.waitForTimeout(600);
  const click = opt('click', 'button');
  const btn = page.locator(click).filter({ visible: true }).first();
  if (await btn.count()) await btn.click();
  const keys = opt('keys', '');
  for (const k of keys.split(',').filter(Boolean)) await page.keyboard.down(k);
  await page.waitForTimeout(+opt('wait', 1500));
  const el = page.locator(opt('selector', '.stage, canvas, main')).first();
  await el.screenshot({ path: path.join(dir, 'thumb.jpg'), type: 'jpeg', quality: 82 });
  await browser.close();
  if (errors.length) { console.error('Console errors:\n' + errors.join('\n')); process.exit(1); }
  console.log('Wrote ' + path.join(dir, 'thumb.jpg'));
})();
