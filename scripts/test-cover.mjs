import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE || 'storage/private/visual-qa-runtime/node_modules/playwright-core', 'index.mjs')).href);
const origin = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const output = path.resolve('storage/private/cover-qa');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
const checks = [];
function pass(name) { checks.push(name); console.log('PASS: ' + name); }
async function open(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  assert.equal((await page.goto(origin + '/')).status(), 200);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.cm-cover-frame img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
  await page.waitForFunction(() => [...document.querySelectorAll('.cm-cover-dots button')].every(b => !b.disabled));
  return { context, page };
}
const active = page => page.locator('.cm-cover-dots [aria-pressed=true]').getAttribute('aria-label');
try {
  let { context, page } = await open();
  assert.equal(await page.locator('.cm-rail-play').count(), 0);
  const first = await active(page);
  await page.waitForFunction(label => document.querySelector('.cm-cover-dots [aria-pressed=true]').getAttribute('aria-label') !== label, first, { timeout: 35000 });
  pass('Cover advances automatically; category pause button removed');
  await page.locator('.cm-banner-copy').hover();
  const held = await active(page); await page.waitForTimeout(8500); assert.equal(await active(page), held);
  pass('Hover holds the cover steady');
  await page.getByRole('button', { name: 'Следующая фотография', exact: true }).click();
  const manual = await active(page); assert.notEqual(manual, held);
  await page.mouse.move(5, 5); await page.waitForTimeout(8500); assert.equal(await active(page), manual);
  pass('Manual navigation works and stops automatic changes');
  // Return to the first photo before comparing the two themes.
  await page.locator('.cm-cover-dots button').first().click();
  await page.waitForTimeout(1250);
  for (const width of [1440, 1024, 1920, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 800 ? 844 : 1000 });
    await page.waitForTimeout(250);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const fits = await page.locator('.cm-cover-controls').evaluate(el => { const a=el.getBoundingClientRect();const b=el.closest('section').getBoundingClientRect();return a.left>=b.left && a.right<=b.right && a.bottom<=b.bottom; });
    assert.ok(fits, `Cover controls fit at ${width}px`);
    for (const theme of ['dark', 'light']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) await page.getByRole('switch').click();
      await page.screenshot({ path: path.join(output, `cover-${width}-${theme}.png`) });
      if (theme === 'dark') assert.equal(await page.locator('.cm-banner-copy p').evaluate(el => getComputedStyle(el).color), 'rgb(208, 209, 212)');
      if (theme === 'light') {
        const colors = await page.locator('.cm-cover-controls').evaluate(el => ({ surface: getComputedStyle(el).backgroundColor, button: getComputedStyle(el.querySelector('button')).color }));
        assert(colors.surface.startsWith('rgba(255, 248, 238,'));
        assert.equal(colors.button, 'rgb(69, 56, 44)');
      }
    }
  }
  pass('Both themes, readable glass copy and unclipped controls at 320–1920px');
  await page.evaluate(() => {
    const root = document.querySelector('.cm-city-cover');
    const dots = root.querySelector('.cm-cover-dots');
    while (dots.children.length < 8) dots.append(dots.firstElementChild.cloneNode(true));
    root.dataset.manyPhotos = 'true';
  });
  assert.ok(await page.locator('.cm-cover-controls').evaluate(el => { const a=el.getBoundingClientRect();const b=el.closest('section').getBoundingClientRect();return a.left>=b.left && a.right<=b.right; }));
  pass('Eight-photo control layout fits the narrowest 320px screen');
  await context.close();
  ({ context, page } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
  const before = await active(page);
  const box = await page.locator('.cm-city-cover').boundingBox();
  const cdp = await context.newCDPSession(page);
  const y = box.y + 55;
  await cdp.send('Input.dispatchTouchEvent', { type:'touchStart',touchPoints:[{x:330,y}] });
  for(let n=1;n<=12;n++) await cdp.send('Input.dispatchTouchEvent', { type:'touchMove',touchPoints:[{x:330-n*20,y}] });
  await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd',touchPoints:[] });
  assert.notEqual(await active(page), before);
  await page.screenshot({ path: path.join(output, 'touch-swipe.png') });
  await cdp.detach(); await context.close();
  pass('Native touch swipe changes the photograph');
  ({ context, page } = await open({ reducedMotion: 'reduce' }));
  const reduced = await active(page); await page.waitForTimeout(8500); assert.equal(await active(page), reduced);
  assert.equal(await page.locator('.cm-cover-frame').first().evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await page.getByRole('button', { name:'Следующая фотография',exact:true }).click();
  assert.notEqual(await active(page), reduced);
  const firstImage = await page.locator('.cm-cover-frame img').first().evaluate(img => img.currentSrc || img.src);
  await context.close();
  pass('Reduced motion disables autoplay and fades but retains navigation');
  context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const brokenUrl = new URL(firstImage, origin).href;
  const brokenImage = new URL(brokenUrl).searchParams.get('url') || new URL(brokenUrl).pathname;
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    return (url.searchParams.get('url') || url.pathname) === brokenImage ? route.abort() : route.continue();
  });
  page = await context.newPage();
  await page.goto(origin + '/');
  await page.waitForFunction(() => {
    const active = document.querySelector('.cm-cover-frame.is-active');
    return active && active !== document.querySelector('.cm-cover-frame') && active.querySelector('img')?.naturalWidth > 0;
  });
  assert(await page.locator('.cm-cover-dots button').first().isDisabled());
  await context.close();
  pass('A failed first photograph falls back to a loaded image even without autoplay');
  assert.deepEqual(errors, []);
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify({ result: 'PASS', checks, errors }, null, 2));
} catch (error) {
  await fs.writeFile(path.join(output, 'report.json'), JSON.stringify({ result: 'FAIL', checks, errors, failure: error.message }, null, 2));
  console.error(error.message); process.exitCode = 1;
} finally { await browser.close(); }
