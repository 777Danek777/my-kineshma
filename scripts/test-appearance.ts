import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { hashPassword } from "better-auth/crypto";
import { scriptDb } from "./script-db";
import { Prisma } from "../src/generated/prisma/client";
import { defaultPhotos, photoSettings, type SiteAppearance, type SitePhoto } from "../src/lib/site-appearance";
import { cityPeriod } from "../src/lib/city-time";

// Dedicated temporary identities; no real editor password or browser profile.
// A local transport can test the app configured behind a public reverse proxy.
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const origin = new URL(process.env.APP_URL || base).origin;
const id = randomUUID();
const memberId = randomUUID();
const password = randomBytes(32).toString("base64url");
const email = `appearance-${id}@example.invalid`;
let cookie = "";
let original: SiteAppearance | undefined;
let usedDefaultPhotos = false;
let lastVersion: number | undefined;
const uploads: string[] = [];
let checks = 0;
function pass(label: string) { console.log(`PASS ${++checks}: ${label}`); }
function payload(settings: SiteAppearance) { return { photos: settings.photos.map(photoSettings), sidebarPhotoId: settings.sidebarPhotoId, interval: settings.interval, version: settings.version }; }
async function request(method: string, route: string, status: number, body?: unknown, auth = cookie, requestOrigin = origin) {
  const headers: Record<string, string> = { Origin: requestOrigin };
  if (auth) headers.Cookie = auth;
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch(base + route, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined, redirect: "manual" });
  assert.equal(response.status, status, `${method} ${route}: expected ${status}, received ${response.status}`);
  return response;
}
async function login(accountEmail: string) {
  const response = await request("POST", "/api/auth/sign-in/email", 200, { email: accountEmail, password }, "");
  return response.headers.getSetCookie().map(value => value.split(";")[0]).join("; ");
}
async function save(settings: SiteAppearance) {
  const response = await request("PATCH", "/api/admin/appearance", 200, payload(settings));
  const next = await response.json() as SiteAppearance; lastVersion = next.version; return next;
}
try {
  await request("GET", "/api/admin/appearance", 401, undefined, "");
  await request("PATCH", "/api/admin/appearance", 401, {}, "");
  await request("POST", "/api/admin/appearance/uploads", 401, new FormData(), "");
  pass("Appearance API and uploads require authentication");
  const passwordHash = await hashPassword(password);
  for (const [userId, role] of [[id, "admin"], [memberId, "user"]]) {
    await scriptDb.user.create({ data: { id: userId, email: `appearance-${userId}@example.invalid`, name: "Appearance QA", role, accounts: { create: { id: randomUUID(), accountId: userId, providerId: "credential", password: passwordHash } } } });
  }
  cookie = await login(email);
  const memberCookie = await login(`appearance-${memberId}@example.invalid`);
  await request("GET", "/api/admin/appearance", 401, undefined, memberCookie);
  await request("PATCH", "/api/admin/appearance", 403, {}, cookie, "https://untrusted.example");
  await request("POST", "/api/admin/appearance/uploads", 403, new FormData(), cookie, "https://untrusted.example");
  pass("Member roles and foreign origins cannot change appearance");
  original = await (await request("GET", "/api/admin/appearance", 200)).json() as SiteAppearance;
  usedDefaultPhotos = (await scriptDb.siteAppearance.findUniqueOrThrow({ where: { id: "main" } })).photos === null;
  const invalid = payload(original);
  await request("PATCH", "/api/admin/appearance", 400, { ...invalid, photos: [] });
  await request("PATCH", "/api/admin/appearance", 400, { ...invalid, photos: invalid.photos.map(p => ({ ...p, enabled: false })) });
  await request("PATCH", "/api/admin/appearance", 400, { ...invalid, photos: [invalid.photos[0], invalid.photos[0]] });
  await request("PATCH", "/api/admin/appearance", 400, { ...invalid, interval: 0 });
  await request("PATCH", "/api/admin/appearance", 400, { ...invalid, photos: [{ ...invalid.photos[0], creditUrl: "javascript:alert(1)" }] });
  await request("PATCH", "/api/admin/appearance", 400, { ...invalid, sidebarPhotoId: randomUUID() });
  await request("PATCH", "/api/admin/appearance", 400, { ...invalid, photos: [{ ...invalid.photos[0], period: "anytime" }] });
  await request("PATCH", "/api/admin/appearance", 400, { ...invalid, photos: defaultPhotos.map(p => ({ ...photoSettings(p), enabled: true, period: "day" })) });
  pass("Empty, duplicate, disabled, unsafe and inconsistent settings rejected");
  const bad = new FormData(); bad.append("file", new File(["not an image"], "fake.jpg", { type: "image/jpeg" }));
  await request("POST", "/api/admin/appearance/uploads", 415, bad);
  const form = new FormData(); form.append("file", new File([await readFile("public/images/cover-gazebo.webp")], "fixture.webp", { type: "image/webp" }));
  const photo = await (await request("POST", "/api/admin/appearance/uploads", 201, form)).json() as SitePhoto;
  uploads.push(photo.id);
  assert.equal(photo.width, 2560); assert.ok(photo.height >= 480);
  await request("GET", photo.src, 404, undefined, "");
  await request("GET", photo.src + "?size=640", 200);
  pass("High-resolution upload is resized safely and remains private before save");
  const photos = [{ ...photo, alt: "Тестовая фотография оформления", caption: "Проверка кадра", focalX: 74, focalY: 28, period: cityPeriod(Date.now()) }, ...original.photos];
  let current = await save({ ...original, photos, sidebarPhotoId: photo.id, interval: 5 });
  assert.equal(current.photos[0].focalX, 74);
  assert.equal(current.sidebarPhotoId, photo.id);
  assert.equal(current.photos[0].period, cityPeriod(Date.now()));
  for (const size of [640, 1280, 2560]) {
    const response = await request("GET", photo.src + `?size=${size}`, 200, undefined, "");
    assert.equal(response.headers.get("content-type"), "image/webp");
    assert.ok(response.headers.get("cache-control")?.includes("no-store"));
  }
  await request("GET", photo.src + "?size=999999", 400, undefined, "");
  const html = await (await fetch(base + "/")).text();
  assert.ok(html.includes(photo.id));
  await request("PATCH", "/api/admin/appearance", 409, payload(original));
  pass("Saved order, framing, interval and sidebar reach the public site; stale writes rejected");
  if (process.env.APPEARANCE_VISUAL === "1") {
    const { chromium } = await import(path.resolve("storage/private/visual-qa-runtime/node_modules/playwright-core/index.mjs").replaceAll("\\", "/").replace(/^([A-Z]):/, "file:///$1:"));
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, extraHTTPHeaders: { Cookie: cookie } });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", () => console.error("Admin UI reported a JavaScript error."));
      // The fixture uses the configured canonical Origin, as a reverse proxy does.
      await page.route("**/api/admin/**", async (route: { request(): { headers(): Record<string, string> }; fetch(options: { headers: Record<string, string> }): Promise<unknown>; fulfill(options: { response: unknown }): Promise<void> }) => {
        // API transport preserves the fixture's Secure cookie when testing over
        // local HTTP. The application still performs real auth and Origin checks.
        const response = await route.fetch({ headers: { ...route.request().headers(), cookie, origin } });
        await route.fulfill({ response });
      });
      await page.goto(base + "/admin/appearance");
      await page.screenshot({ path: "storage/private/palette-review/appearance-admin-loading.png" });
      await page.getByRole("heading", { name: "Оформление сайта", exact: true }).waitFor();
      pass("Admin appearance page loads through the authenticated UI");
      const first = page.getByRole("region", { name: "Фотография 1", exact: true });
      await first.getByLabel("Подпись на обложке").fill("Кадр из кабинета редакции");
      await first.getByLabel("Когда показывать").selectOption("evening");
      const saveResponse = page.waitForResponse((response: { url(): string; request(): { method(): string } }) => response.url().endsWith("/api/admin/appearance") && response.request().method() === "PATCH");
      await page.getByRole("button", { name: "Сохранить оформление", exact: true }).click();
      const response = await saveResponse;
      assert.equal(response.status(), 200);
      lastVersion = (await response.json() as SiteAppearance).version;
      await page.getByText("Оформление сохранено. Фотографии обновлены на главной странице.", { exact: true }).waitFor();
      current = await (await request("GET", "/api/admin/appearance", 200)).json() as SiteAppearance; lastVersion = current.version;
      assert.equal(current.photos[0].caption, "Кадр из кабинета редакции");
      assert.equal(current.photos[0].period, "evening");
      await page.screenshot({ path: "storage/private/palette-review/appearance-admin.png" });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(300);
      assert.ok(await page.locator(".adm-sidebar").evaluate((el: HTMLElement) => el.getBoundingClientRect().right <= 1));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: "storage/private/palette-review/appearance-admin-mobile.png" });
      await page.reload(); await first.getByLabel("Подпись на обложке").waitFor();
      assert.equal(await first.getByLabel("Подпись на обложке").inputValue(), "Кадр из кабинета редакции");
      pass("Admin UI edits, saves and reloads actual settings; mobile has no overflow");
      await context.close();
    } finally { await browser.close(); }
  }
  current = await save({ ...current, photos: current.photos.map(p => p.id === photo.id ? { ...p, enabled: false } : p), sidebarPhotoId: current.photos.find(p => p.id !== photo.id && p.enabled)!.id });
  await request("GET", photo.src, 404, undefined, "");
  pass("Hidden appearance images become private again");
  const single = { ...current.photos.find(p => p.enabled)!, period: cityPeriod(Date.now()) };
  current = await save({ ...current, photos: [single], sidebarPhotoId: single.id });
  const singleHtml = await (await fetch(base + "/demo")).text();
  assert.ok(!singleHtml.includes('class="cm-cover-controls"'));
  pass("A one-photo cover works without unnecessary slideshow controls");
} catch (error) {
  console.error(error instanceof assert.AssertionError ? error.message : "Appearance integration failed; credentials suppressed.");
  process.exitCode = 1;
} finally {
  try {
    if (original && lastVersion) {
      const current = await (await request("GET", "/api/admin/appearance", 200)).json() as SiteAppearance;
      assert.equal(current.version, lastVersion, "Another editor changed appearance; refusing to overwrite their changes.");
      const restored = await save({ ...original, version: current.version });
      if (usedDefaultPhotos) {
        const result = await scriptDb.siteAppearance.updateMany({ where: { id: "main", version: restored.version }, data: { photos: Prisma.DbNull, version: { increment: 1 } } });
        assert.equal(result.count, 1, "Another editor changed the restored defaults.");
      }
    }
    const settings = await scriptDb.siteAppearance.findUnique({ where: { id: "main" } });
    const root = path.resolve(process.env.UPLOAD_DIR || "storage/uploads", "appearance");
    for (const uploadId of uploads) {
      assert.ok(!JSON.stringify(settings?.photos).includes(uploadId), "An uploaded fixture is still published; refusing deletion.");
      await scriptDb.appearanceImage.deleteMany({ where: { id: uploadId } });
      for (const size of [640, 1280, 2560]) {
        const file = path.resolve(root, `${uploadId}-${size}.webp`);
        assert.equal(path.dirname(file), root);
        await unlink(file).catch((error: NodeJS.ErrnoException) => { if (error.code !== "ENOENT") throw error; });
      }
    }
    await scriptDb.actionLimit.deleteMany({ where: { key: `appearance-uploads:${id}` } });
    await scriptDb.user.deleteMany({ where: { id: { in: [id, memberId] }, email: { endsWith: "@example.invalid" } } });
    pass("Original appearance restored; temporary images, identities and files removed");
  } catch { console.error("Fixture cleanup requires inspection; no real editor data was overwritten."); process.exitCode = 1; }
  await scriptDb.$disconnect();
}
