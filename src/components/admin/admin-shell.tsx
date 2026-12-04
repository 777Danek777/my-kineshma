"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { adminFetch, errorMessage } from "./api";
import { AdminIcon, type IconName } from "./ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandMark } from "@/components/brand";
import { InstallAppButton } from "@/components/install-app-button";
import { SessionRefresh } from "./session-refresh";

const navigation: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "Обзор", icon: "dashboard" },
  { href: "/admin/posts", label: "Публикации", icon: "posts" },
  { href: "/admin/submissions", label: "Входящие заявки", icon: "edit" },
  { href: "/admin/comments", label: "Комментарии", icon: "posts" },
  { href: "/admin/categories", label: "Категории", icon: "categories" },
  { href: "/admin/appearance", label: "Оформление", icon: "image" },
  { href: "/admin/settings", label: "Настройки", icon: "dashboard" },
];

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const menu = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = menu.current;
    const trigger = menuButton.current;
    const focusable = () => [...(panel?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),[tabindex="0"]') ?? [])].filter(element => element.getClientRects().length > 0);
    focusable()[0]?.focus({ preventScroll: true });
    const handleKey = (event: KeyboardEvent) => {
      // A native dialog inside the menu owns Escape and Tab while it is open.
      if (panel?.querySelector("dialog[open]")) return;
      if (event.key === "Escape") { event.preventDefault(); setMobileOpen(false); }
      if (event.key !== "Tab") return;
      const items = focusable();
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && (document.activeElement === first || !panel?.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !panel?.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
    };
    const breakpoint = window.matchMedia("(max-width: 760px)");
    const resize = () => { if (!breakpoint.matches) setMobileOpen(false); };
    document.addEventListener("keydown", handleKey);
    breakpoint.addEventListener("change", resize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
      breakpoint.removeEventListener("change", resize);
      trigger?.focus({ preventScroll: true });
    };
  }, [mobileOpen]);
  async function logout() {
    if (!window.dispatchEvent(new Event("my-kineshma:before-admin-leave", { cancelable: true }))) return;
    setLoggingOut(true);
    setError("");
    try {
      await adminFetch("/api/auth/sign-out", { method: "POST", body: "{}" });
      window.location.replace("/admin/login");
    } catch (error) {
      setError(errorMessage(error));
      setLoggingOut(false);
    }
  }
  const section = pathname.startsWith("/admin/categories")
    ? "Категории"
    : pathname.startsWith("/admin/appearance")
      ? "Оформление"
    : pathname.startsWith("/admin/settings")
      ? "Настройки"
    : pathname.startsWith("/admin/submissions")
      ? "Входящие заявки"
      : pathname.startsWith("/admin/comments")
        ? "Комментарии"
        : pathname.startsWith("/admin/posts")
          ? "Публикации"
          : "Обзор";
  return (
    <div className="adm-root">
      <SessionRefresh />
      <a className="adm-skip" href="#admin-content">
        Перейти к содержимому
      </a>
      <aside ref={menu} id="admin-navigation" className={`adm-sidebar${mobileOpen ? " adm-sidebar-open" : ""}`} role={mobileOpen ? "dialog" : undefined} aria-modal={mobileOpen || undefined} aria-label="Навигация редакции">
        <button type="button" className="adm-mobile-menu-close" onClick={() => setMobileOpen(false)} aria-label="Закрыть меню редакции">×</button>
        <Link
          className="adm-brand"
          href="/admin"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark className="adm-city-mark" size={44} />
          <span>
            моя кинешма
            <span className="adm-brand-caption">Кабинет редакции</span>
          </span>
        </Link>
        <div className="adm-nav-caption">УПРАВЛЕНИЕ САЙТОМ</div>
        <nav aria-label="Разделы админки" className="adm-nav">
          {navigation.map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === item.href
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={active ? "is-active" : ""}
                onClick={() => setMobileOpen(false)}
              >
                <AdminIcon name={item.icon} />
                {item.label}
                {active && <span className="adm-nav-dot" />}
              </Link>
            );
          })}
        </nav>
        <div className="adm-sidebar-note">
          <span className="adm-sidebar-note-icon">
            <AdminIcon name="edit" />
          </span>
          <strong>Истории вашего города</strong>
          <p>
            Создавайте материалы, сохраняйте идеи и делитесь новостями с
            читателями.
          </p>
          <Link href="/admin/posts/new" onClick={() => setMobileOpen(false)}>
            Написать новость
          </Link>
        </div>
        <div className="adm-sidebar-bottom">
          <InstallAppButton editor className="adm-install-link" />
          <Link href="/" className="adm-site-link">
            <AdminIcon name="external" size={18} />
            Открыть сайт
          </Link>
          <div className="adm-user">
            <span className="adm-avatar">
              {(user.name || user.email).slice(0, 1).toUpperCase()}
            </span>
            <span>
              <strong>{user.name || "Администратор"}</strong>
              <small title={user.email}>{user.email}</small>
            </span>
          </div>
          <button
            type="button"
            className="adm-logout"
            onClick={logout}
            disabled={loggingOut}
          >
            <AdminIcon name="logout" size={18} />
            {loggingOut ? "Выходим…" : "Выйти из аккаунта"}
          </button>
          {error && (
            <p role="alert" className="adm-sidebar-error">
              {error}
            </p>
          )}
        </div>
      </aside>
      {mobileOpen && (
        <button
          type="button"
          className="adm-overlay"
          aria-label="Закрыть меню"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <div className="adm-workspace">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-button"
              ref={menuButton}
              aria-controls="admin-navigation"
              aria-label={mobileOpen ? "Закрыть меню" : "Открыть меню"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <AdminIcon name="menu" />
            </button>
            <span className="adm-breadcrumb">
              Редакция <span aria-hidden="true">/</span> <span>{section}</span>
            </span>
          </div>
          <div className="adm-topbar-actions"><Link href="/" className="adm-return-site"><AdminIcon name="external" size={17} />На сайт</Link><ThemeToggle /></div>
        </header>
        <main id="admin-content" className="adm-main">
          {children}
        </main>
        <footer className="adm-footer">
          Моя Кинешма <span>Кабинет редакции</span>
        </footer>
      </div>
      <nav className="adm-mobile-tabs" aria-label="Быстрые разделы">
        {[
          { href: "/admin", label: "Обзор", icon: "dashboard" as const },
          { href: "/admin/submissions", label: "Входящие", icon: "edit" as const },
          { href: "/admin/posts", label: "Записи", icon: "posts" as const },
          { href: "/", label: "На сайт", icon: "external" as const },
        ].map(item => <Link key={item.href} href={item.href} aria-current={(item.href === "/admin" ? pathname === item.href : item.href !== "/" && pathname.startsWith(item.href)) ? "page" : undefined}><AdminIcon name={item.icon} size={20} /><span>{item.label}</span></Link>)}
      </nav>
    </div>
  );
}
