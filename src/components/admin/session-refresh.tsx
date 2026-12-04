"use client";

import { useEffect } from "react";

export function SessionRefresh() {
  useEffect(() => {
    let lastAttempt = 0;
    const controller = new AbortController();
    const refresh = () => {
      if (document.visibilityState !== "visible" || Date.now() - lastAttempt < 30_000) return;
      lastAttempt = Date.now();
      // The response can renew the HttpOnly cookie; server component reads cannot.
      void fetch("/api/auth/get-session", { credentials: "same-origin", cache: "no-store", signal: controller.signal }).catch(() => {});
    };
    refresh();
    const timer = window.setInterval(refresh, 15 * 60_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort(); window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return null;
}
