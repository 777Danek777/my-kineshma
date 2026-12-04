import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import "./not-found.css";

export default function NotFound() {
  return <div className="not-found-page">
    <header><Link href="/" title="На главную"><Brand compact /></Link><ThemeToggle /></header>
    <main>
      <p className="not-found-code" aria-hidden="true">404</p>
      <h1>Здесь пока тихо</h1>
      <p>Такой страницы нет. Возможно, ссылка изменилась или публикация больше недоступна.</p>
      <Link href="/" className="not-found-home">Вернуться к ленте города →</Link>
    </main>
    <footer>Моя Кинешма · Город. Люди. События.</footer>
  </div>;
}
