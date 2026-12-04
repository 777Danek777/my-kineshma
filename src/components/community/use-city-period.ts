"use client";

import { useSyncExternalStore } from "react";
import { cityPeriod, type DayPeriod } from "@/lib/city-time";

function subscribe(listener: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function tick() {
    listener();
    timer = setTimeout(tick, 60_000 - Date.now() % 60_000 + 25);
  }
  function wake() { clearTimeout(timer); tick(); }
  tick();
  window.addEventListener("focus", wake);
  document.addEventListener("visibilitychange", wake);
  return () => { clearTimeout(timer); window.removeEventListener("focus", wake); document.removeEventListener("visibilitychange", wake); };
}
const snapshot = () => cityPeriod(Date.now());
export function useCityPeriod(initialPeriod: DayPeriod) {
  return useSyncExternalStore(subscribe, snapshot, () => initialPeriod);
}
