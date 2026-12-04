import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(path.resolve(process.env.PLAYWRIGHT_MODULE || 'storage/private/visual-qa-runtime/node_modules/playwright-core', 'index.mjs')).href);
const origin = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const output = path.resolve('storage/private/day-cycle-qa');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const report = { checks: [], errors: [] };
const pass = message => { report.checks.push(message); console.log('PASS: ' + message); };
const cases = [
  { period: 'morning', time: '2026-12-04T04:30:00Z', theme: 'light', expected: ['river-boulevard', 'volga-bank', 'riverboat'] },
  { period: 'day', time: '2026-12-04T10:00:00Z', theme: 'light', expected: ['sunny-square', 'summer-promenade', 'volga-clouds', 'panorama'] },
  { period: 'evening', time: '2026-12-04T16:00:00Z', theme: 'dark', expected: ['volga-dusk', 'sunset', 'evening-skyline'] },
  { period: 'night', time: '2026-12-04T20:30:00Z', theme: 'dark', expected: ['night-bridge', 'night-lamps', 'night-reflections', 'night-city'] },
];
function observe(page) {
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') report.errors.push(m.text()); });
}
async function ready(page, period) {
  await page.waitForFunction(value => document.querySelector('.cm-city-cover')?.dataset.period === value, period);
  await page.locator('.cm-cover-frame img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
  assert.ok((await page.locator('.cm-cover-frame').evaluateAll(items => items.map(el => el.dataset.photoPeriod))).every(value => value === period));
}
try {
  for (const [index, item] of cases.entries()) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: index % 2 ? 'Asia/Tokyo' : 'America/Los_Angeles' });
    const page = await context.newPage(); observe(page);
    await page.clock.setFixedTime(new Date(item.time));
    await page.goto(origin + '/'); await ready(page, item.period);
    const ids = await page.locator('.cm-cover-frame').evaluateAll(items => items.map(el => el.dataset.photoId));
    assert.deepEqual(ids, item.expected);
    if (await page.locator('html').getAttribute('data-theme') !== item.theme) await page.getByRole('switch').click();
    await page.screenshot({ path: path.join(output, item.period + '-desktop.png') });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (let frame = 0; frame < ids.length; frame++) {
      await page.locator('.cm-cover-dots button').nth(frame).click();
      await page.locator('.cm-city-cover').screenshot({ path: path.join(output, `curated-${item.period}-${ids[frame]}-desktop.png`) });
    }
    await page.locator('.cm-cover-dots button').first().click();
    await page.getByRole('button', { name: 'Следующая фотография', exact: true }).click();
    await page.waitForTimeout(1250);
    await page.screenshot({ path: path.join(output, item.period + '-second.png') });
    await page.getByRole('switch').click();
    assert.equal(await page.locator('.cm-city-cover').getAttribute('data-period'), item.period);
    await page.getByRole('switch').click();
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(220);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: path.join(output, `${item.period}-${width}.png`) });
      if (width === 390) for (let frame = 0; frame < ids.length; frame++) {
        await page.locator('.cm-cover-dots button').nth(frame).click();
        await page.locator('.cm-city-cover').screenshot({ path: path.join(output, `curated-${item.period}-${ids[frame]}-mobile.png`) });
      }
    }
    pass(`${item.period}: only assigned photos in foreign time zones; theme switch preserves the schedule; mobile fits`);
    await context.close();
  }
  for (const [before, after, start] of [
    ['night', 'morning', '2026-12-04T01:59:00Z'],
    ['morning', 'day', '2026-12-04T06:59:00Z'],
    ['day', 'evening', '2026-12-04T13:59:00Z'],
    ['evening', 'night', '2026-12-04T18:59:00Z'],
  ]) {
    const context = await browser.newContext({ timezoneId: 'Pacific/Honolulu', reducedMotion: 'reduce' });
    const page = await context.newPage(); observe(page);
    await page.clock.install({ time: new Date(start) });
    await page.clock.pauseAt(new Date(Date.parse(start) + 1000));
    await page.goto(origin + '/'); await ready(page, before);
    await page.getByRole('button', { name: 'Следующая фотография', exact: true }).click();
    await page.clock.fastForward(60_000); await ready(page, after);
    assert.equal(await page.locator('.cm-cover-frame.is-active').count(), 1);
    assert.equal(await page.locator('.cm-cover-frame.is-active').getAttribute('data-photo-period'), after);
    pass(`${before} → ${after}: switches on the open page even after manual navigation and with reduced motion`);
    await context.close();
  }
  assert.deepEqual(report.errors, []);
  report.result = 'PASS';
} catch (error) { report.result = 'FAIL'; report.failure = error.message; console.error(error.message); process.exitCode = 1; }
finally { await fs.writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2)); await browser.close(); }
