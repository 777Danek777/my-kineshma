import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { adminRequest, apiError, HttpError, noStoreJson, readLimitedBody } from "@/server/http";
import { serverConfig } from "@/server/config";
import { prisma } from "@/server/db/client";
import { consumeLimit } from "@/server/rate-limit";

export const runtime = "nodejs";
const formats: Record<string, string> = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" };
export async function POST(request: Request) {
  const saved: string[] = [];
  try {
    const admin = await adminRequest(request, true);
    await consumeLimit(`appearance-uploads:${admin.id}`, 30, 3600);
    const contentType = request.headers.get("content-type");
    if (!contentType?.startsWith("multipart/form-data;")) throw new HttpError(415, "Выберите фотографию.");
    const bytes = await readLimitedBody(request, 12 * 1024 * 1024 + 65536);
    let form: FormData;
    try { form = await new Request(request.url, { method: "POST", headers: { "Content-Type": contentType }, body: new Uint8Array(bytes).buffer }).formData(); }
    catch { throw new HttpError(400, "Не удалось прочитать файл."); }
    const files = form.getAll("file");
    if (files.length !== 1 || !(files[0] instanceof File)) throw new HttpError(400, "Загружайте по одной фотографии.");
    const file = files[0];
    if (!formats[file.type] || !file.size || file.size > 12 * 1024 * 1024) throw new HttpError(415, "Нужна фотография JPEG, PNG или WebP до 12 МБ.");
    let original: Buffer;
    let width: number;
    let height: number;
    try {
      const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000, failOn: "error", animated: false });
      const meta = await input.metadata();
      if (meta.format !== formats[file.type] || (meta.pages ?? 1) > 1) throw new Error("Invalid format");
      const result = await input.rotate().resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true }).webp({ quality: 92 }).toBuffer({ resolveWithObject: true });
      original = result.data; width = result.info.width; height = result.info.height;
    } catch { throw new HttpError(415, "Файл повреждён или слишком большой. Используйте обычное фото до 40 мегапикселей без анимации."); }
    if (width < 1200 || height < 480) throw new HttpError(400, "Для чёткой обложки нужно фото не меньше 1200 × 480 px. Лучше — горизонтальный оригинал от 2400 px.");
    const id = randomUUID();
    const directory = path.join(serverConfig().uploadDirectory, "appearance");
    await mkdir(directory, { recursive: true });
    for (const size of [640, 1280, 2560]) {
      const output = size === 2560 ? original : await sharp(original).resize({ width: size, withoutEnlargement: true }).webp({ quality: 90 }).toBuffer();
      const filename = path.join(directory, `${id}-${size}.webp`);
      await writeFile(filename, output, { flag: "wx" }); saved.push(filename);
    }
    await prisma.appearanceImage.create({ data: { id, filename: `${id}-2560.webp`, width, height, byteSize: original.length } });
    saved.length = 0;
    return noStoreJson({ id, src: `/site-images/${id}`, width, height, builtin: false, alt: "Фотография Кинешмы", caption: "", credit: "", creditUrl: "", enabled: true, focalX: 50, focalY: 50, period: "day" }, 201);
  } catch (error) {
    await Promise.all(saved.map(file => unlink(file).catch(() => {})));
    return apiError(error);
  }
}
