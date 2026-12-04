import { revalidatePath } from "next/cache";
import { adminRequest, apiError, noStoreJson, readJson } from "@/server/http";
import { getAppearance, updateAppearance } from "@/server/settings/appearance";

export const runtime = "nodejs";
export async function GET(request: Request) {
  try { await adminRequest(request); return noStoreJson(await getAppearance()); }
  catch (error) { return apiError(error); }
}
export async function PATCH(request: Request) {
  try {
    await adminRequest(request, true);
    const result = await updateAppearance(await readJson(request));
    revalidatePath("/");
    return noStoreJson(result);
  } catch (error) { return apiError(error); }
}
