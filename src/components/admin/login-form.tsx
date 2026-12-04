"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminIcon, AdminNotice } from "./ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandMark } from "@/components/brand";

export function LoginForm({ loginUrl }: { loginUrl: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const [showLoginLink, setShowLoginLink] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setShowLoginLink(false);
    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email")).trim(),
          password: form.get("password"),
          rememberMe: form.get("rememberMe") === "on",
        }),
      });
      if (!response.ok) {
        setShowLoginLink(response.status === 403);
        setError(
          response.status === 429
            ? "Слишком много попыток входа. Подождите несколько минут и попробуйте снова."
            : response.status === 403
              ? "Вход с этого адреса недоступен. Откройте кабинет по основному адресу сайта."
              : response.status >= 500
                ? "Сервер временно недоступен. Попробуйте войти немного позже."
                : response.status === 401 || response.status === 400
                  ? "Не удалось войти. Проверьте почту и пароль и попробуйте снова."
                  : "Не удалось выполнить вход. Обновите страницу и попробуйте снова.",
        );
        setBusy(false);
        return;
      }
      // A full request prevents a previously cached anonymous route from surviving sign-in.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/admin");
    } catch {
      setError(
        "Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.",
      );
      setBusy(false);
    }
  }
  return (
    <main className="adm-login">
      <div className="adm-login-theme"><ThemeToggle /></div>
      <div className="adm-login-brand">
        <BrandMark className="adm-city-mark" size={48} />
        <span>моя кинешма</span>
      </div>
      <div className="adm-login-card">
        <span className="adm-login-lock">
          <AdminIcon name="lock" size={26} />
        </span>
        <p className="adm-eyebrow">КАБИНЕТ РЕДАКЦИИ</p>
        <h1>С возвращением</h1>
        <p className="adm-description">
          Войдите, чтобы управлять публикациями сайта.
        </p>
        <form onSubmit={submit} className="adm-login-form">
          {error && (
            <AdminNotice>
              {error}
              {showLoginLink && <> <a href={loginUrl}>Открыть страницу входа</a></>}
            </AdminNotice>
          )}
          <label className="adm-field">
            Электронная почта
            <input
              type="email"
              name="email"
              autoComplete="username"
              placeholder="name@example.ru"
              required
              disabled={busy}
            />
          </label>
          <label className="adm-field">
            Пароль
            <span className="adm-password-wrap">
              <input
                type={visible ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                required
                disabled={busy}
              />
              <button
                type="button"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
              >
                {visible ? "Скрыть" : "Показать"}
              </button>
            </span>
          </label>
          <label className="adm-remember">
            <input type="checkbox" name="rememberMe" defaultChecked disabled={busy} />
            <span>Запомнить на этом устройстве<small>30 дней без повторного входа. Для вашего телефона или компьютера.</small></span>
          </label>
          <button
            type="submit"
            className="adm-button adm-button-primary adm-login-submit"
            disabled={busy}
          >
            {busy ? "Входим…" : "Войти в кабинет"}
          </button>
        </form>
        <p className="adm-login-help">
          Доступ только для редакции.
          <br />
          Если вы забыли пароль, обратитесь к владельцу сайта.
        </p>
      </div>
      <Link href="/" className="adm-login-back">
        Вернуться на сайт
      </Link>
    </main>
  );
}
