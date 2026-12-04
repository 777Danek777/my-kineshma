import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/server/db/client";
import { getAdminSession } from "@/server/auth/guards";
import { serverConfig } from "@/server/config";
import { getPublicAppearance } from "@/server/settings/appearance";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin" };
type Context = { params: Promise<{ id: string }> };
async function serve(request: Request, context: Context, head = false) {
  const { id } = await context.params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404, headers });
  const size = new URL(request.url).searchParams.get("size") ?? "2560";
  if (!["640", "1280", "2560"].includes(size)) return new Response(null, { status: 400, headers });
  try {
    const image = await prisma.appearanceImage.findUnique({ where: { id } });
    if (!image) return new Response(null, { status: 404, headers });
    const appearance = await getPublicAppearance();
    if (!appearance.photos.some(p => p.id === id) && !(await getAdminSession(request.headers))) return new Response(null, { status: 404, headers });
    const bytes = await readFile(path.join(serverConfig().uploadDirectory, "appearance", `${id}-${size}.webp`));
    return new Response(head ? null : new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp", "Content-Length": String(bytes.length) } });
  } catch { return new Response(null, { status: 404, headers }); }
}
export async function GET(request: Request, context: Context) { return serve(request, context); }
export async function HEAD(request: Request, context: Context) { return serve(request, context, true); }
