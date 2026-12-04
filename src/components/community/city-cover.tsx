"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { photosForPeriod, type SiteAppearance } from "@/lib/site-appearance";
import { periodDetails, type DayPeriod } from "@/lib/city-time";
import { CityPhoto } from "./city-photo";
import { Icon } from "@/components/ui/icon";

function subscribe(callback: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback); document.addEventListener("visibilitychange", callback);
  return () => { media.removeEventListener("change", callback); document.removeEventListener("visibilitychange", callback); };
}
const canAnimate = () => !document.hidden && !matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CityCover({ appearance, period }: { appearance: SiteAppearance; period: DayPeriod }) {
  const photos = photosForPeriod(appearance, period);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [manual, setManual] = useState(false);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set());
  const [failed, setFailed] = useState<Set<number>>(() => new Set());
  const root = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const motion = useSyncExternalStore(subscribe, canAnimate, () => false);
  const photo = photos[active] ?? photos[0];
  useEffect(() => {
    if (!root.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(root.current); return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!motion || !visible || hovered || focused || manual || photos.length < 2) return;
    const timer = setInterval(() => {
      setActive(index => {
        for (let offset = 1; offset < photos.length; offset++) {
          const next = (index + offset) % photos.length;
          if (loaded.has(next) && !failed.has(next)) return next;
        }
        return index;
      });
    }, appearance.interval * 1000);
    return () => clearInterval(timer);
  }, [motion, visible, hovered, focused, manual, photos.length, appearance.interval, loaded, failed]);
  function choose(index: number) { setManual(true); if (loaded.has(index) && !failed.has(index)) setActive(index); }
  function step(direction: number) {
    for (let offset = 1; offset < photos.length; offset++) {
      const next = (active + direction * offset + photos.length) % photos.length;
      if (loaded.has(next) && !failed.has(next)) { choose(next); return; }
    }
  }
  if (!photo) return null;
  return <section ref={root} className="cm-city-banner cm-city-cover" data-period={period} data-many-photos={photos.length > 4 || undefined} aria-labelledby="community-title" aria-roledescription="карусель"
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
    onTouchStart={e => { setManual(true); touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
    onTouchEnd={e => { const start = touch.current; touch.current = null; if (!start) return; const dx = e.changedTouches[0].clientX - start.x; const dy = e.changedTouches[0].clientY - start.y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1); }}
    onTouchCancel={() => { touch.current = null; }}>
    <div className="cm-cover-photos">
      {photos.map((item, index) => <div key={item.id} data-photo-id={item.id} data-photo-period={item.period} className={`cm-cover-frame${index === active ? " is-active" : ""}`} aria-hidden={index !== active}>
        <CityPhoto photo={item} sizes="(max-width: 560px) 100vw, (max-width: 1236px) 72vw, 850px" preload={index === 0}
          onLoad={() => {
            setLoaded(current => new Set(current).add(index));
            setActive(current => failed.has(current) ? index : current);
          }}
          onError={() => {
            setFailed(current => new Set(current).add(index));
            setActive(current => current === index ? [...loaded].find(candidate => candidate !== index && !failed.has(candidate)) ?? current : current);
          }} />
      </div>)}
    </div>
    <div className="cm-banner-shade" />
    <div className="cm-banner-copy">
      <span className="cm-eyebrow"><span className="cm-banner-dot" /> МОЯ КИНЕШМА · ГОРОД. ЛЮДИ. СОБЫТИЯ.</span>
      <h1 id="community-title">Город рядом.<br /><span>Люди — ещё ближе.</span></h1>
      <p>Ваши истории, фотографии и разговоры о Кинешме.</p>
    </div>
    <div className="cm-banner-caption" title={`По времени Кинешмы · ${periodDetails[period].hours}`}>{periodDetails[period].caption}</div>
    <div className="cm-cover-bottom">
      <span className="cm-cover-place"><Icon name="pin" size={14} />{photo.caption || "Моя Кинешма"}</span>
      {photos.length > 1 && <div className="cm-cover-controls" role="group" aria-label="Фотографии Кинешмы">
        <button type="button" className="cm-cover-prev" onClick={() => step(-1)} aria-label="Предыдущая фотография"><Icon name="chevron" size={16} /></button>
        <div className="cm-cover-dots">{photos.map((item, index) => <button key={item.id} type="button" aria-label={`Фото ${index + 1}: ${item.caption || item.alt}`} aria-pressed={index === active} disabled={!loaded.has(index) || failed.has(index)} onClick={() => choose(index)}><span /></button>)}</div>
        <button type="button" onClick={() => step(1)} aria-label="Следующая фотография"><Icon name="chevron" size={16} /></button>
      </div>}
    </div>
  </section>;
}
