import assert from 'node:assert/strict';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { hashPassword } from 'better-auth/crypto';
import { scriptDb } from './script-db.ts';

const origin = new URL(process.env.APP_URL).origin;
assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const { chromium } = await import(pathToFileURL(path.resolve('storage/private/visual-qa-runtime/node_modules/playwright-core/index.mjs')).href);
const axe = await readFile('storage/private/audit-runtime/node_modules/axe-core/axe.min.js', 'utf8');
const tag = randomUUID();
const userId = randomUUID();
const categoryId = randomUUID();
const postId = randomUUID();
const draftId = randomUUID();
const submissionId = randomUUID();
const email = `interface-audit-${tag}@example.invalid`;
const password = randomBytes(24).toString('base64url');
const slug = `interface-audit-${tag}`;
const receipt = `interface-audit-${tag}`;
const output = path.resolve('storage/private/site-audit/interface');
const report = [];
let browser;
let created = false;
try {
  await mkdir(output, { recursive: true });
  await scriptDb.$transaction(async tx => {
    await tx.user.create({ data: { id: userId, email, name: 'Проверка интерфейса', role: 'admin', accounts: { create: { id: randomUUID(), accountId: userId, providerId: 'credential', password: await hashPassword(password) } } } });
    await tx.category.create({ data: { id: categoryId, slug, name: `Проверка ${tag.slice(0, 6)}` } });
    await tx.post.create({ data: { id: postId, slug, title: 'Проверка интерфейса — прогулка у Волги', content: 'Временная запись для проверки сайта. После завершения проверки будет удалена.\n\nПроверяем чтение, реакции и обсуждение городских историй.', excerpt: 'Временная запись для проверки интерфейса.', status: 'PUBLISHED', publishedAt: new Date(), categoryId, authorId: userId, sourceType: 'RESIDENT', publicAuthorName: 'Редактор' } });
    await tx.post.create({ data: { id: draftId, slug: `${slug}-draft`, title: 'Проверка — неопубликованный черновик', content: 'Временный черновик для проверки редактора.', excerpt: '', categoryId, authorId: userId } });
    await tx.submissionReceipt.create({ data: { key: receipt, payloadHash: createHash('sha256').update(tag).digest('hex') } });
    await tx.submission.create({ data: { id: submissionId, receiptKey: receipt, title: 'Проверка — заявка от жителя', content: 'Временная заявка для проверки формы модерации.', publicAuthorName: 'Житель', senderName: 'Житель', contact: 'audit@example.invalid', categoryId } });
    await tx.comment.createMany({ data: [
      { postId, displayName: 'Житель', content: 'Временный опубликованный комментарий для проверки.', status: 'APPROVED' },
      { postId, displayName: 'Автор', content: 'Временный комментарий для проверки модерации.', status: 'PENDING' },
    ] });
  });
  created = true;
  browser = await chromium.launch({ executablePath: process.env.VISUAL_CHROMIUM_PATH || chromium.executablePath(), headless: true });
  const loginContext = await browser.newContext();
  const login = await loginContext.request.post(origin + '/api/auth/sign-in/email', { headers: { Origin: origin }, data: { email, password, rememberMe: true } });
  assert.equal(login.status(), 200);
  const state = await loginContext.storageState();
  await loginContext.close();
  const routes = [
    ['home', '/', false], ['photos', '/?view=photos', false], ['residents', '/?view=resident', false], ['events', '/?view=events', false],
    ['search-empty', '/?q=does-not-exist-audit', false], ['article', `/news/${slug}`, false], ['suggest', '/suggest-news', false], ['login', '/admin/login', false],
    ['dashboard', '/admin', true], ['posts', '/admin/posts', true], ['new-post', '/admin/posts/new', true], ['edit-post', `/admin/posts/${draftId}`, true],
    ['submissions', '/admin/submissions', true], ['submission', `/admin/submissions/${submissionId}`, true], ['comments', '/admin/comments', true],
    ['categories', '/admin/categories', true], ['appearance', '/admin/appearance', true], ['settings', '/admin/settings', true], ['not-found', '/audit-missing-page', false],
  ];
  const only = process.env.AUDIT_ROUTES?.split(',');
  for (const width of [1440, 390]) for (const theme of ['dark', 'light']) {
    const contexts = await Promise.all([false, true].map(admin => browser.newContext({ ...(admin ? { storageState: state } : {}), viewport: { width, height: width === 390 ? 844 : 1000 }, isMobile: width === 390, hasTouch: width === 390, reducedMotion: 'reduce' })));
    for (const context of contexts) await context.addInitScript(value => localStorage.setItem('my-kineshma-theme', value), theme);
    for (const [name, route, admin] of routes) {
      if (only && !only.includes(name)) continue;
      const page = await contexts[admin ? 1 : 0].newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const response = await page.goto(origin + route);
      await page.locator('h1').first().waitFor();
      if (admin) await page.locator('.adm-loading').waitFor({ state: 'hidden' });
      await page.waitForTimeout(300);
      await page.addScriptTag({ content: axe });
      const audit = await page.evaluate(async () => {
        const result = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
        return result.violations.map(item => ({ id: item.id, impact: item.impact, description: item.help, nodes: item.nodes.map(node => ({ target: node.target, html: node.html, reason: node.failureSummary })) }));
      });
      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        brokenImages: [...document.images].filter(img => img.complete && !img.naturalWidth && img.getBoundingClientRect().width > 0).map(img => img.getAttribute('src')),
      }));
      const result = { name, width, theme, status: response.status(), ...layout, errors, violations: audit };
      report.push(result);
      await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
      await page.screenshot({ path: path.join(output, `${name}-${width}-${theme}.png`) });
      console.log(JSON.stringify({ page: name, width, theme, status: result.status, overflow: layout.overflow, brokenImages: layout.brokenImages.length, errors: errors.length, issues: audit.map(item => `${item.id}:${item.nodes.length}`) }));
      await page.close();
    }
    for (const context of contexts) await context.close();
  }
} finally {
  await browser?.close();
  await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  if (created) {
    await scriptDb.submission.deleteMany({ where: { id: submissionId } });
    await scriptDb.submissionReceipt.deleteMany({ where: { key: receipt } });
    await scriptDb.post.deleteMany({ where: { id: { in: [postId, draftId] } } });
    await scriptDb.category.deleteMany({ where: { id: categoryId } });
    await scriptDb.user.deleteMany({ where: { id: userId } });
    await scriptDb.actionLimit.deleteMany({ where: { key: `login:${createHash('sha256').update(email).digest('hex')}` } });
  }
  await scriptDb.$disconnect();
}
console.log(`Audited ${report.length} page/theme/viewport combinations; report: ${path.join(output, 'report.json')}`);
if (report.some(page => page.violations.length || page.overflow || page.brokenImages.length || page.errors.length || page.status !== (page.name === 'not-found' ? 404 : 200))) process.exitCode = 1;
