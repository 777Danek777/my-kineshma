"use client";

import { useEffect, type RefObject } from "react";

/** Protect typed content during refreshes, link navigation and editor sign-out. */
export function useUnsavedChanges(active: boolean, { allowLeave, message = "Есть несохранённые изменения. Уйти со страницы и потерять их?" }: { allowLeave?: RefObject<boolean>; message?: string } = {}) {
  useEffect(() => {
    if (!active) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (allowLeave?.current) return;
      event.preventDefault(); event.returnValue = "";
    };
    const confirmLeave = (event: Event) => {
      if (allowLeave?.current || window.confirm(message)) return;
      event.preventDefault(); event.stopImmediatePropagation();
    };
    const beforeNavigate = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search) return;
      confirmLeave(event);
    };
    window.addEventListener("beforeunload", beforeUnload);
    window.addEventListener("my-kineshma:before-admin-leave", confirmLeave);
    document.addEventListener("click", beforeNavigate, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      window.removeEventListener("my-kineshma:before-admin-leave", confirmLeave);
      document.removeEventListener("click", beforeNavigate, true);
    };
  }, [active, allowLeave, message]);
}
