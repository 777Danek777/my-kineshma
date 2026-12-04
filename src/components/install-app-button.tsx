"use client";

import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { BrandMark } from "@/components/brand";
import styles from "./install-app-button.module.css";

type InstallPrompt = Event & { prompt(): Promise<{ outcome: "accepted" | "dismissed" }> };
function installed() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
function subscribe(callback: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => { media.removeEventListener("change", callback); window.removeEventListener("appinstalled", callback); };
}

export function InstallAppButton({ editor = false, className }: { editor?: boolean; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const prompt = useRef<InstallPrompt | null>(null);
  const titleId = useId();
  const standalone = useSyncExternalStore(subscribe, installed, () => false);
  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); prompt.current = event as InstallPrompt; };
    window.addEventListener("beforeinstallprompt", capture);
    return () => window.removeEventListener("beforeinstallprompt", capture);
  }, []);
  async function install() {
    if (prompt.current) {
      const event = prompt.current;
      prompt.current = null;
      try { await event.prompt(); return; } catch { /* Show the browser's manual installation steps. */ }
    }
    dialog.current?.showModal();
  }
  if (standalone) return null;
  return <>
    <button type="button" className={className} onClick={install}>{editor ? "Кабинет на телефоне" : "На главный экран"}</button>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.content}>
        <BrandMark size={56} />
        <h2 id={titleId}>{editor ? "Редакция всегда под рукой" : "Моя Кинешма на главном экране"}</h2>
        <p>{editor ? "Значок откроет сразу кабинет — заявки жителей, публикации и комментарии." : "Открывайте городскую ленту одним касанием, как приложение."}</p>
        <h3>На iPhone</h3>
        <ol><li>Откройте эту страницу в Safari.</li><li>Нажмите «Поделиться» и выберите «На экран “Домой”».</li><li>Если есть переключатель «Открывать как веб-приложение», включите его. Нажмите «Добавить».</li></ol>
        {editor && <p>Откройте новый значок и войдите с галочкой «Запомнить на этом устройстве».</p>}
        <details><summary>На Android или компьютере</summary><p>В меню браузера выберите «Установить приложение» или «Добавить на главный экран».</p></details>
        <p className={styles.note}>Для телефона используйте постоянный HTTPS-адрес сайта. Кабинету требуется интернет.</p>
        <button type="button" className={styles.close} onClick={() => dialog.current?.close()}>Понятно</button>
      </div>
    </dialog>
  </>;
}
