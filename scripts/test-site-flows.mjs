import assert from 'node:assert/strict';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { lstat, realpath, unlink } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { hashPassword } from 'better-auth/crypto';
import { scriptDb } from './script-db.ts';

const origin = new URL(process.env.APP_URL).origin;
assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const { chromium } = await import(pathToFileURL(path.resolve('storage/private/visual-qa-runtime/node_modules/playwright-core/index.mjs')).href);
const run = randomUUID(), userId = randomUUID(), categoryId = randomUUID();
const email = `flows-${run}@example.invalid`, password = randomBytes(24).toString('base64url');
const title = `Проверка сайта ${run.slice(0, 8)}`, submissionText = `Проверка заявки ${run}`;
const categoryName = `Проверка ${run.slice(0, 8)}`;
const linkedPosts = [];
let browser, admin, visitor, page, publicPage, passed = 0;
const pass = name => console.log(`PASS ${++passed}: ${name}`);
async function responseClick(button, pathname) {
  const pending = page.waitForResponse(response => new URL(response.url()).pathname === pathname && ['POST','PATCH','DELETE'].includes(response.request().method()));
  await button.click(); const response = await pending;
  assert(response.ok(), `${pathname}: ${response.status()}`);
  return response.json();
}
async function confirmClick(button) { page.once('dialog', dialog => dialog.accept()); await button.click(); }
try {
  await scriptDb.user.create({ data: { id: userId, email, name: 'Проверка сайта', role: 'admin', accounts: { create: { id: randomUUID(), accountId: userId, providerId: 'credential', password: await hashPassword(password) } } } });
  await scriptDb.category.create({ data: { id: categoryId, name: categoryName, slug: `flows-${run}` } });
  browser = await chromium.launch({ executablePath: process.env.VISUAL_CHROMIUM_PATH || chromium.executablePath(), headless: true });
  admin = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  visitor = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await visitor.grantPermissions(['clipboard-read', 'clipboard-write']);
  const signIn = await admin.request.post(origin + '/api/auth/sign-in/email', { headers: { Origin: origin }, data: { email, password, rememberMe: true } });
  assert.equal(signIn.status(), 200);
  page = await admin.newPage(); publicPage = await visitor.newPage();
  await page.goto(origin + '/admin/posts/new');
  await page.locator('#post-title').waitFor();
  await page.getByRole('button', { name: 'Сохранить черновик', exact: true }).click();
  await page.getByText('Добавьте текст, заголовок, фотографию или видео.', { exact: true }).waitFor();
  await page.locator('#post-title').fill(title);
  await page.locator('#post-content').fill('Временная публикация для проверки всех действий. Она будет удалена после теста.');
  await page.getByRole('combobox', { name: 'Категория', exact: true }).click();
  await page.getByRole('option', { name: categoryName, exact: true }).click();
  const photoInput = page.locator('input[type=file][accept*="image/"]');
  await photoInput.setInputFiles({ name: 'bad.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') });
  await page.getByText(/Выберите непустые фотографии/).waitFor();
  await photoInput.setInputFiles(['public/icons/app-512.png', 'public/icons/apple-touch-icon.png']);
  await page.getByRole('button', { name: 'Убрать фотографию 2', exact: true }).waitFor();
  await page.locator('input[type=file][accept*="video/"]').setInputFiles('tests/fixtures/flower.webm');
  await page.getByRole('button', { name: 'Убрать видео', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Предпросмотр', exact: true }).click();
  await page.locator('.adm-article-preview').waitFor();
  const saved = await responseClick(page.getByRole('button', { name: 'Сохранить черновик', exact: true }), '/api/admin/posts');
  const postId = saved.post.id;
  assert.equal(saved.post.images.length, 2); assert.equal(saved.post.videos.length, 1);
  pass('editor validates empty/invalid input, uploads two photos and WebM, previews and saves a draft');
  const published = await responseClick(page.getByRole('button', { name: 'Опубликовать', exact: true }), `/api/admin/posts/${postId}`);
  assert.equal(published.post.status, 'PUBLISHED');
  const postUrl = origin + '/news/' + published.post.slug;
  await publicPage.goto(postUrl);
  await publicPage.getByRole('heading', { name: title, exact: true }).waitFor();
  await publicPage.waitForFunction(() => document.querySelector('video')?.readyState >= 1);
  const like = publicPage.locator('.sp-like');
  await like.click(); await publicPage.waitForFunction(() => document.querySelector('.sp-like').getAttribute('aria-pressed') === 'true');
  await like.click(); await publicPage.waitForFunction(() => document.querySelector('.sp-like').getAttribute('aria-pressed') === 'false');
  await publicPage.locator('.sp-share').click();
  await publicPage.getByRole('button', { name: 'Скопировать ссылку', exact: true }).click();
  assert.equal(await publicPage.evaluate(() => navigator.clipboard.readText()), postUrl);
  await publicPage.addScriptTag({ path: 'storage/private/audit-runtime/node_modules/axe-core/axe.min.js' });
  const galleryNames = await publicPage.evaluate(async () => (await window.axe.run(document, { runOnly: ['label-content-name-mismatch'] })).violations.map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) })));
  assert.deepEqual(galleryNames, [], 'Visible labels must match accessible names, including the photo counter.');
  const photoTrigger = publicPage.locator('.sp-photo').first();
  await photoTrigger.click();
  const lightbox = publicPage.locator('.sp-lightbox[open]');
  await lightbox.waitFor();
  const firstPhoto = await lightbox.locator('img').getAttribute('src');
  await publicPage.keyboard.press('ArrowRight');
  assert.notEqual(await lightbox.locator('img').getAttribute('src'), firstPhoto);
  await publicPage.keyboard.press('Escape');
  assert(await photoTrigger.evaluate(el => el === document.activeElement));
  pass('published page loads media; visitor can like/unlike and copy the permanent link');
  const commentText = `Проверка комментария ${run}`;
  await publicPage.locator('textarea[name=content]').fill(commentText);
  await publicPage.waitForTimeout(2500);
  const commentResponse = publicPage.waitForResponse(response => new URL(response.url()).pathname.endsWith('/comments') && response.request().method() === 'POST');
  await publicPage.locator('.sc-submit').click();
  assert((await commentResponse).ok());
  const comment = await scriptDb.comment.findFirst({ where: { postId, content: commentText } });
  assert(comment);
  pass('visitor comment form submits exactly the entered text');
  await publicPage.goto(origin + '/suggest-news');
  await publicPage.locator('#suggest-content').fill(submissionText);
  let protectedDraft = false;
  publicPage.once('dialog', async dialog => { protectedDraft = true; await dialog.dismiss(); });
  await publicPage.locator('.brand-link').first().click();
  assert(protectedDraft);
  assert.equal(await publicPage.locator('#suggest-content').inputValue(), submissionText);
  await publicPage.getByRole('button', { name: 'От своего имени', exact: true }).click();
  await publicPage.locator('#suggest-display-name').fill('Проверка формы');
  await publicPage.waitForTimeout(2500);
  const submitted = publicPage.waitForResponse(response => new URL(response.url()).pathname === '/api/submissions' && response.request().method() === 'POST');
  await publicPage.locator('.suggest-submit').click();
  assert((await submitted).ok());
  await publicPage.locator('.suggest-success').waitFor();
  let submission = await scriptDb.submission.findFirst({ where: { content: submissionText } });
  assert(submission);
  if (submission.postId) linkedPosts.push(submission.postId);
  await page.goto(origin + `/admin/submissions/${submission.id}`);
  if (submission.status === 'PENDING') {
    await page.getByRole('combobox', { name: 'Категория', exact: true }).click();
    await page.getByRole('option', { name: categoryName, exact: true }).click();
    page.once('dialog', dialog => dialog.accept());
    await responseClick(page.getByRole('button', { name: 'Одобрить и опубликовать', exact: true }), `/api/admin/submissions/${submission.id}/approve`);
    submission = await scriptDb.submission.findUniqueOrThrow({ where: { id: submission.id } });
    linkedPosts.push(submission.postId);
  }
  assert.equal(submission.status, 'APPROVED');
  const residentPost = await scriptDb.post.findUniqueOrThrow({ where: { id: submission.postId } });
  await publicPage.goto(origin + '/news/' + residentPost.slug);
  await publicPage.getByText(submissionText, { exact: true }).waitFor();
  pass('resident sends a named submission, editor publishes it, and the result is visible on the site');

  for (const [route, change] of [
    ['/admin/appearance', async () => { const field = page.locator('input[maxlength="100"]').first(); await field.fill((await field.inputValue()) + ' — проверка'); }],
    ['/admin/settings', async () => { await page.locator('input[type=checkbox]').first().click(); }],
    [`/admin/posts/${postId}`, async () => { await page.locator('#post-title').fill(title + ' — не сохранено'); }],
  ]) {
    await page.goto(origin + route); await change();
    let warned = false;
    page.once('dialog', async dialog => { warned = true; await dialog.dismiss(); });
    await page.locator('.adm-return-site').click();
    assert(warned); assert.equal(new URL(page.url()).pathname, route);
    const leave = page.waitForEvent('dialog');
    const navigation = page.goto(origin + '/admin');
    await (await leave).accept(); await navigation;
  }
  pass('appearance, moderation settings and post editor protect unsaved changes on site navigation');
  await page.setViewportSize({ width: 390, height: 844 });
  const trigger = page.getByRole('button', { name: 'Открыть меню', exact: true });
  await trigger.click();
  const menu = page.getByRole('dialog', { name: 'Навигация редакции' });
  await menu.waitFor();
  assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden');
  for (let i = 0; i < 17; i++) { await page.keyboard.press('Tab'); assert(await menu.evaluate(el => el.contains(document.activeElement))); }
  await page.keyboard.press('Escape');
  assert(await trigger.evaluate(el => el === document.activeElement));
  assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden');
  pass('mobile admin menu traps focus, closes with Escape and restores focus and scrolling');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(origin + `/admin/posts/${postId}`);
  await confirmClick(page.getByRole('button', { name: 'Снять с публикации', exact: true }));
  await page.getByText('Изменения сохранены. Новость скрыта от посетителей сайта.', { exact: true }).waitFor();
  assert.equal((await visitor.request.get(postUrl)).status(), 404);
  await confirmClick(page.getByRole('button', { name: 'Удалить публикацию', exact: true }));
  await page.waitForURL(origin + '/admin/posts');
  assert.equal(await scriptDb.post.count({ where: { id: postId } }), 0);
  pass('unpublishing hides the page and explicit deletion removes the test publication');
} finally {
  await browser?.close();
  const submissions = await scriptDb.submission.findMany({ where: { content: submissionText }, select: { id: true, postId: true, receiptKey: true } });
  await scriptDb.submission.deleteMany({ where: { id: { in: submissions.map(s => s.id) } } });
  await scriptDb.submissionReceipt.deleteMany({ where: { key: { in: submissions.map(s => s.receiptKey) } } });
  await scriptDb.post.deleteMany({ where: { OR: [{ authorId: userId }, { id: { in: [...linkedPosts, ...submissions.map(s => s.postId)].filter(Boolean) } }] } });
  const media = await scriptDb.mediaAsset.findMany({ where: { uploadedById: userId } });
  const directory = await realpath(path.resolve(process.env.UPLOAD_DIR || 'storage/uploads'));
  for (const asset of media) {
    assert(new RegExp(`^${asset.id}\\.(webp|webm|mp4)$`).test(asset.filename));
    const file = path.resolve(directory, asset.filename); assert.equal(path.dirname(file), directory);
    try { const info = await lstat(file); assert(info.isFile() && !info.isSymbolicLink()); assert.equal(path.dirname(await realpath(file)), directory); await unlink(file); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  await scriptDb.mediaAsset.deleteMany({ where: { uploadedById: userId } });
  await scriptDb.category.deleteMany({ where: { id: categoryId } });
  await scriptDb.user.deleteMany({ where: { id: userId } });
  await scriptDb.actionLimit.deleteMany({ where: { key: { in: [`uploads:${userId}`, `login:${createHash('sha256').update(email).digest('hex')}`] } } });
  await scriptDb.$disconnect();
}
console.log(`All ${passed} complete browser workflows passed; fixtures removed.`);
