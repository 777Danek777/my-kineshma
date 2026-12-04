import assert from 'node:assert/strict';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { hashPassword } from 'better-auth/crypto';
import { scriptDb } from './script-db.ts';

const origin = new URL(process.env.APP_URL).origin;
assert(['127.0.0.1', 'localhost'].includes(new URL(origin).hostname), 'Editor checks require a local server.');
const { chromium } = await import(pathToFileURL(path.resolve('storage/private/visual-qa-runtime/node_modules/playwright-core/index.mjs')).href);
const id = randomUUID();
const email = `editor-qa-${id}@example.invalid`;
const password = randomBytes(24).toString('base64url');
const output = path.resolve('storage/private/editor-qa');
let browser;
let groups = 0;
const pass = message => { console.log(`PASS ${++groups}: ${message}`); };
async function noOverflow(page) {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Horizontal overflow');
}
try {
  await mkdir(output, { recursive: true });
  await scriptDb.user.create({ data: { id, email, name: 'Редактор', role: 'admin', emailVerified: true, accounts: { create: { id: randomUUID(), accountId: id, providerId: 'credential', password: await hashPassword(password) } } } });
  browser = await chromium.launch({ executablePath: process.env.VISUAL_CHROMIUM_PATH || chromium.executablePath(), headless: true });
  let context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  let page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);
  assert.equal(await page.locator('a[href^="/demo"]').count(), 0);
  assert.equal(await page.locator('.cm-demo-strip').count(), 0);
  await page.getByRole('link', { name: 'Кабинет редакции', exact: true }).click();
  await page.waitForURL('**/admin/login');
  assert(await page.getByRole('checkbox', { name: /Запомнить/ }).isChecked());
  await page.locator('[name=email]').fill(email);
  await page.locator('[name=password]').fill(password);
  await page.getByRole('button', { name: 'Войти в кабинет' }).click();
  await page.waitForURL(origin + '/admin');
  await page.locator('.adm-review-queue').waitFor();
  const stored = await context.storageState();
  const sessionCookie = stored.cookies.find(cookie => cookie.name.endsWith('session_token'));
  assert(sessionCookie && sessionCookie.httpOnly && sessionCookie.expires > Date.now() / 1000 + 29 * 86400);
  pass('footer → sign-in → dashboard, remembered cookie persists for 30 days');
  let overviewRequests = 0;
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/admin/overview') overviewRequests++; });
  const refetched = page.waitForResponse(response => response.url().endsWith('/api/admin/overview'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await refetched;
  assert(overviewRequests > 0);
  pass('dashboard refreshes when returning to the tab');

  for (const [route, manifest, start] of [['/admin', '/editor.webmanifest', '/admin'], ['/', '/site.webmanifest', '/']]) {
    await page.goto(origin + route);
    assert.deepEqual(await page.locator('link[rel=manifest]').evaluateAll(nodes => nodes.map(n => new URL(n.href).pathname)), [manifest]);
    const response = await context.request.get(origin + manifest);
    assert.equal(response.status(), 200);
    const data = await response.json();
    assert.equal(data.start_url, start);
    assert.equal(data.display, 'standalone');
    assert.equal(data.scope, '/');
    for (const icon of data.icons) assert.equal((await context.request.get(origin + icon.src)).status(), 200);
    assert.equal(await page.locator('link[rel=apple-touch-icon]').getAttribute('href'), '/icons/apple-touch-icon.png');
  }
  const formerDemo = await context.request.get(origin + '/demo', { maxRedirects: 0 });
  assert.equal(formerDemo.status(), 308);
  assert.equal(new URL(formerDemo.headers().location, origin).pathname, '/');
  pass('public/editor installation metadata, icons and retired demo redirect');

  await page.getByRole('button', { name: 'На главный экран', exact: true }).click();
  await page.getByRole('dialog').waitFor();
  await page.getByRole('dialog').getByRole('button', { name: 'Понятно' }).click();
  await page.getByRole('link', { name: 'Кабинет редакции', exact: true }).click();
  await page.waitForURL(origin + '/admin');
  await page.getByRole('button', { name: 'Кабинет на телефоне' }).click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  pass('installation instructions open and close on the site and in the editor');

  for (const theme of ['dark', 'light']) {
    await page.evaluate(t => localStorage.setItem('my-kineshma-theme', t), theme);
    await page.reload();
    await page.locator('.adm-review-queue').waitFor();
    await noOverflow(page);
    const colors = await page.locator('.adm-root').evaluate(el => ({ bg: getComputedStyle(el).backgroundColor, accent: getComputedStyle(el).getPropertyValue('--adm-theme-accent').trim() }));
    assert.equal(colors.bg, theme === 'dark' ? 'rgb(25, 27, 30)' : 'rgb(247, 250, 252)');
    assert.equal(colors.accent, theme === 'dark' ? '#efb782' : '#286784');
    await page.screenshot({ path: path.join(output, `desktop-${theme}.png`) });
  }
  assert.deepEqual(errors, []);
  await context.close();
  // A new browser context has only saved cookies, with no tab/session state.
  context = await browser.newContext({ storageState: stored, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  page = await context.newPage();
  await page.goto(origin + '/admin');
  await page.locator('.adm-review-queue').waitFor();
  assert.equal(new URL(page.url()).pathname, '/admin');
  pass('saved login survives closing and reopening the browser context');

  for (const width of [320, 390, 760]) {
    await page.setViewportSize({ width, height: 844 });
    await noOverflow(page);
    const dock = page.getByRole('navigation', { name: 'Быстрые разделы' });
    assert(await dock.isVisible());
    for (const link of await dock.getByRole('link').all()) assert((await link.boundingBox()).height >= 44);
    await dock.getByRole('link', { name: 'Входящие', exact: true }).click();
    await page.getByRole('heading', { name: 'Входящие заявки' }).waitFor();
    await noOverflow(page);
    await dock.getByRole('link', { name: 'На сайт', exact: true }).click();
    await page.getByRole('link', { name: 'Кабинет редакции', exact: true }).click();
    await page.locator('.adm-review-queue').waitFor();
    await noOverflow(page);
    if (width === 390) await page.screenshot({ path: path.join(output, 'mobile-dark.png') });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('switch', { name: 'Тёмная тема' }).click();
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.adm-stat')).backgroundColor === 'rgb(255, 255, 255)');
  await page.screenshot({ path: path.join(output, 'mobile-light.png') });
  await page.getByRole('button', { name: 'Открыть меню', exact: true }).click();
  await page.getByRole('button', { name: 'Кабинет на телефоне', exact: true }).click();
  await page.getByRole('dialog', { name: 'Редакция всегда под рукой' }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog', { name: 'Редакция всегда под рукой' }).waitFor({ state: 'hidden' });
  assert(await page.getByRole('dialog', { name: 'Навигация редакции' }).isVisible(), 'Closing installation instructions must leave the mobile menu open.');
  await page.getByRole('link', { name: 'Оформление', exact: true }).click();
  await page.getByRole('button', { name: 'Сохранить оформление' }).waitFor();
  await noOverflow(page);
  const save = await page.getByRole('button', { name: 'Сохранить оформление' }).boundingBox();
  const dock = await page.getByRole('navigation', { name: 'Быстрые разделы' }).boundingBox();
  assert(save.y + save.height <= dock.y, 'Save action must stay above the mobile navigation.');
  pass('320/390/760px navigation, site/editor round trips, themes and unobstructed save action');
  const signout = await context.request.post(origin + '/api/auth/sign-out', { headers: { Origin: origin }, data: {} });
  assert.equal(signout.status(), 200);
  await page.goto(origin + '/admin');
  await page.waitForURL('**/admin/login');
  pass('explicit logout still closes the remembered session');
  await context.close();
} finally {
  await browser?.close();
  await scriptDb.user.deleteMany({ where: { id } });
  await scriptDb.rateLimit.deleteMany({ where: { key: `login:${createHash('sha256').update(email).digest('hex')}` } });
  await scriptDb.$disconnect();
}
console.log(`All ${groups} editor workflow checks passed.`);
