import type { Metadata } from "next";
import { requireAdmin } from "@/server/auth/guards";
import { AppearanceManager } from "@/components/admin/appearance-manager";
export const metadata: Metadata = { title: "Оформление сайта" };
export default async function AppearancePage() {
  await requireAdmin();
  return <AppearanceManager />;
}
