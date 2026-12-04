import "server-only";
import { z } from "zod";
import { prisma } from "@/server/db/client";
import { HttpError } from "@/server/http";
import { defaultAppearance, defaultPhotos, photoLibrary, maxAppearancePhotos, maxPhotosPerPeriod, photoSettings, type SiteAppearance, type SitePhoto } from "@/lib/site-appearance";
import { dayPeriods } from "@/lib/city-time";

const photoId = z.string().max(80).refine(id => photoLibrary.some(p => p.id === id) || z.uuid().safeParse(id).success);
const photoSchema = z.strictObject({
  id: photoId, alt: z.string().trim().min(3).max(220), caption: z.string().trim().max(100),
  credit: z.string().trim().max(120), creditUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(2048)]),
  enabled: z.boolean(), focalX: z.number().int().min(0).max(100), focalY: z.number().int().min(0).max(100),
  period: z.enum(dayPeriods),
});
const photosSchema = z.array(photoSchema).min(1).max(maxAppearancePhotos).refine(photos => new Set(photos.map(p => p.id)).size === photos.length, "Фотографии не должны повторяться.");
const settingsSchema = z.strictObject({ photos: photosSchema, sidebarPhotoId: photoId, interval: z.number().int().min(5).max(30), version: z.number().int().positive() });

export async function getAppearance(): Promise<SiteAppearance> {
  const row = await prisma.siteAppearance.findUniqueOrThrow({ where: { id: "main" } });
  // Old saved collections have no period. Keep every existing choice and assign
  // stock photos their known period; unclassified custom photos start as daytime.
  const legacy = z.array(photoSchema.extend({ period: z.enum(dayPeriods).optional() })).parse(row.photos ?? defaultPhotos.map(photoSettings));
  const photos = photosSchema.parse(legacy.map(p => ({ ...p, period: p.period ?? photoLibrary.find(b => b.id === p.id)?.period ?? "day" })));
  const assets = await prisma.appearanceImage.findMany({ where: { id: { in: photos.map(p => p.id) } } });
  const resolved: SitePhoto[] = photos.flatMap(photo => {
    const builtin = photoLibrary.find(p => p.id === photo.id);
    if (builtin) return [{ ...builtin, ...photo, credit: builtin.credit, creditUrl: builtin.creditUrl }];
    const asset = assets.find(a => a.id === photo.id);
    return asset ? [{ ...photo, src: `/site-images/${asset.id}`, width: asset.width, height: asset.height, builtin: false }] : [];
  });
  return { photos: resolved, sidebarPhotoId: resolved.some(p => p.id === row.sidebarPhotoId) ? row.sidebarPhotoId : resolved.find(p => p.id === defaultAppearance.sidebarPhotoId)?.id ?? resolved[0]?.id ?? defaultAppearance.sidebarPhotoId, interval: row.interval, version: row.version };
}

export async function getPublicAppearance(): Promise<SiteAppearance> {
  const appearance = await getAppearance();
  return { ...appearance, photos: appearance.photos.filter(p => p.enabled || p.id === appearance.sidebarPhotoId) };
}

export async function updateAppearance(input: unknown) {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) throw new HttpError(400, "Проверьте фотографии, подписи и интервал показа (5–30 секунд).");
  const { photos, sidebarPhotoId, interval, version } = parsed.data;
  if (dayPeriods.some(period => photos.filter(p => p.enabled && p.period === period).length > maxPhotosPerPeriod)) throw new HttpError(400, "Для каждого времени суток можно включить до восьми фотографий.");
  if (!photos.some(p => p.enabled)) throw new HttpError(400, "Оставьте хотя бы одну фотографию для показа.");
  if (!photos.some(p => p.id === sidebarPhotoId)) throw new HttpError(400, "Для боковой карточки выберите одну из фотографий подборки.");
  await prisma.$transaction(async tx => {
    const customIds = photos.filter(p => !photoLibrary.some(b => b.id === p.id)).map(p => p.id);
    if (await tx.appearanceImage.count({ where: { id: { in: customIds } } }) !== customIds.length) throw new HttpError(400, "Одна из фотографий больше недоступна. Загрузите её заново.");
    const normalized = photos.map(p => {
      const builtin = photoLibrary.find(b => b.id === p.id);
      return builtin ? { ...p, credit: builtin.credit, creditUrl: builtin.creditUrl } : p;
    });
    const result = await tx.siteAppearance.updateMany({ where: { id: "main", version }, data: { photos: normalized, sidebarPhotoId, interval, version: { increment: 1 } } });
    if (!result.count) throw new HttpError(409, "Оформление уже изменено в другой вкладке. Перезагрузите страницу перед сохранением.");
  });
  return getAppearance();
}
