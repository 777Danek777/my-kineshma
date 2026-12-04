"use client";

import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import "./not-found.css";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <div className="not-found-page">
    <header><Link href="/" title="На главную"><Brand compact /></Link><ThemeToggle /></header>
    <main>
      <h1>Не удалось загрузить страницу</h1>
      <p>Проверьте подключение и попробуйте ещё раз. Если сервер временно недоступен, вернитесь немного позже.</p>
      <button type="button" className="not-found-home" onClick={retry}>Попробовать снова</button>
      <Link className="error-home-link" href="/">Вернуться на главную</Link>
    </main>
    <footer>Моя Кинешма · Город. Люди. События.</footer>
  </div>;
}
