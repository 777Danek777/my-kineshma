import type { Metadata } from "next";
import "./admin.css";
import "./admin-theme.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: {
    default: "Кабинет редакции — Моя Кинешма",
    template: "%s — Кабинет редакции",
  },
  robots: { index: false, follow: false },
  manifest: "/editor.webmanifest",
  applicationName: "Моя Кинешма · Редакция",
  appleWebApp: { capable: true, title: "Редакция", statusBarStyle: "default" },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
