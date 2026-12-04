import assert from "node:assert/strict";
import { test } from "node:test";
import { cityPeriod, dayPeriods } from "../src/lib/city-time";
import { defaultAppearance, defaultPhotos, photosForPeriod, sidebarPhotoForPeriod, type SiteAppearance } from "../src/lib/site-appearance";

test("Kineshma periods change at exact Moscow boundaries, including midnight", () => {
  for (const [time, expected] of [
    ["00:00:00", "night"], ["04:59:59", "night"], ["05:00:00", "morning"],
    ["09:59:59", "morning"], ["10:00:00", "day"], ["16:59:59", "day"],
    ["17:00:00", "evening"], ["21:59:59", "evening"], ["22:00:00", "night"], ["23:59:59", "night"],
  ]) assert.equal(cityPeriod(new Date(`2026-12-04T${time}+03:00`)), expected, time);
});

test("The same instant has the same period regardless of the visitor's time zone or season", () => {
  assert.equal(cityPeriod(new Date("2026-12-04T02:00:00Z")), "morning");
  assert.equal(cityPeriod(new Date("2026-12-03T18:00:00-08:00")), "morning");
  assert.equal(cityPeriod(new Date("2026-06-04T02:00:00Z")), "morning");
  assert.equal(cityPeriod(new Date("2026-06-04T22:30:00Z")), "night");
});

test("Every stock collection contains three to four photos of its own period", () => {
  for (const period of dayPeriods) {
    const photos = photosForPeriod(defaultAppearance, period);
    assert.ok(photos.length >= 3 && photos.length <= 4);
    assert.ok(photos.every(p => p.enabled && p.period === period));
  }
});

test("Empty or disabled collections fall back only to matching stock photos", () => {
  const settings: SiteAppearance = { ...defaultAppearance, photos: defaultPhotos.filter(p => p.period === "day") };
  const night = photosForPeriod(settings, "night");
  assert.ok(night.every(p => p.period === "night"));
  assert.ok(night.every(p => !settings.photos.some(own => own.id === p.id)));
  const disabled = { ...defaultAppearance, photos: defaultPhotos.map(p => ({ ...p, enabled: false })) };
  assert.ok(photosForPeriod(disabled, "morning").every(p => p.period === "morning"));
});

test("Custom order and sidebar preference are respected only in their assigned period", () => {
  const night = defaultPhotos.filter(p => p.period === "night" && p.enabled).reverse();
  const settings = { ...defaultAppearance, photos: [...night, ...defaultPhotos.filter(p => p.period !== "night")] };
  assert.deepEqual(photosForPeriod(settings, "night").map(p => p.id), night.map(p => p.id));
  assert.equal(sidebarPhotoForPeriod(settings, "night").id, night[0].id);
  assert.equal(sidebarPhotoForPeriod(settings, "morning").id, "river-boulevard");
  assert.equal(sidebarPhotoForPeriod(settings, "day").period, "day");
});
