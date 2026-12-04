"use client";

import { useUnsavedChanges } from "@/components/use-unsaved-changes";

import { useRef, useState } from "react";
import { defaultPhotos, maxAppearancePhotos, maxPhotosPerPeriod, photoSettings, type SiteAppearance, type SitePhoto } from "@/lib/site-appearance";
import { dayPeriods, periodDetails, type DayPeriod } from "@/lib/city-time";
import { CityPhoto } from "@/components/community/city-photo";
import { adminFetch, errorMessage, useAdminData } from "./api";
import { AdminLoading, AdminNotice, PageHeading } from "./ui";
import styles from "./appearance-manager.module.css";

export function AppearanceManager() {
  const { data, error, loading, reload } = useAdminData<SiteAppearance>("/api/admin/appearance");
  if (loading) return <AdminLoading />;
  if (error || !data) return <AdminNotice>{error || "Не удалось загрузить оформление."} <button type="button" className="adm-inline-button" onClick={reload}>Повторить</button></AdminNotice>;
  return <AppearanceEditor key={data.version} initial={data} />;
}

function AppearanceEditor({ initial }: { initial: SiteAppearance }) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [previewId, setPreviewId] = useState(initial.photos[0]?.id);
  const [periodFilter, setPeriodFilter] = useState<DayPeriod | "all">("all");
  const fileInput = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const preview = draft.photos.find(p => p.id === previewId) ?? draft.photos[0];
  const enabled = draft.photos.filter(p => p.enabled);
  useUnsavedChanges(dirty || busy);
  function change(update: Partial<SiteAppearance>) { setDraft(current => ({ ...current, ...update })); setSuccess(""); setError(""); }
  function updatePhoto(id: string, update: Partial<SitePhoto>) {
    const photos = draft.photos.map(p => p.id === id ? { ...p, ...update } : p);
    const sidebarPhotoId = photos.some(p => p.id === draft.sidebarPhotoId) ? draft.sidebarPhotoId : photos[0]?.id ?? "";
    change({ photos, sidebarPhotoId });
  }
  function remove(id: string) {
    const photos = draft.photos.filter(p => p.id !== id);
    change({ photos, sidebarPhotoId: draft.sidebarPhotoId === id ? photos[0]?.id ?? "" : draft.sidebarPhotoId });
  }
  function reorder(index: number, direction: number) {
    const photos = [...draft.photos]; [photos[index], photos[index + direction]] = [photos[index + direction], photos[index]];
    change({ photos });
  }
  async function upload(file?: File) {
    if (!file || busy || draft.photos.length >= maxAppearancePhotos) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const body = new FormData(); body.append("file", file);
      const photo = await adminFetch<SitePhoto>("/api/admin/appearance/uploads", { method: "POST", body });
      change({ photos: [...draft.photos, { ...photo, period: periodFilter === "all" ? "day" : periodFilter }], sidebarPhotoId: draft.sidebarPhotoId || photo.id });
      setPreviewId(photo.id);
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); if (fileInput.current) fileInput.current.value = ""; }
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); if (busy) return;
    if (!enabled.length) { setError("Включите хотя бы одну фотографию."); return; }
    if (dayPeriods.some(period => enabled.filter(p => p.period === period).length > maxPhotosPerPeriod)) { setError("Для одного времени суток можно включить до восьми фотографий."); return; }
    if (!draft.photos.some(p => p.id === draft.sidebarPhotoId)) { setError("Выберите фотографию для боковой карточки."); return; }
    setBusy(true); setError(""); setSuccess("");
    try {
      const result = await adminFetch<SiteAppearance>("/api/admin/appearance", { method: "PATCH", body: JSON.stringify({ photos: draft.photos.map(photoSettings), sidebarPhotoId: draft.sidebarPhotoId, interval: draft.interval, version: draft.version }) });
      setDraft(result); setSaved(result); setSuccess("Оформление сохранено. Фотографии обновлены на главной странице.");
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }
  return <div className={styles.root}>
    <PageHeading eyebrow="ЛИЦО ВАШЕГО ГОРОДА" title="Оформление сайта" description="Утренняя, дневная, вечерняя и ночная Кинешма — каждый снимок в своё время." action={<a href="/" target="_blank" rel="noopener noreferrer" className="adm-button adm-button-secondary">Открыть сайт ↗</a>} />
    {error && <AdminNotice>{error}</AdminNotice>}{success && <AdminNotice kind="success">{success}</AdminNotice>}
    <form onSubmit={save}>
      <fieldset disabled={busy} className={styles.fieldset}>
        {preview && <section className={styles.preview} aria-label="Предпросмотр кадрирования обложки">
          <CityPhoto photo={preview} sizes="(max-width: 900px) 100vw, 1000px" />
          <div className={styles.previewCopy}><small>МОЯ КИНЕШМА</small><strong>Город рядом.<br /><span>Люди — ещё ближе.</span></strong><p>Предпросмотр обложки</p></div>
          <span className={styles.previewCaption}>{preview.caption || "Моя Кинешма"}</span>
        </section>}
        <div className={styles.toolbar}><div><h2>Фотографии обложки <span>{draft.photos.length}/{maxAppearancePhotos}</span></h2><p>До восьми включённых фото на каждое время суток. Изменения появятся после сохранения.</p></div>
          <button type="button" className="adm-button adm-button-primary" disabled={draft.photos.length >= maxAppearancePhotos} onClick={() => fileInput.current?.click()}>＋ Добавить фотографию</button>
          <input ref={fileInput} className={styles.file} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Загрузить фотографию оформления" onChange={event => upload(event.target.files?.[0])} />
        </div>
        <p className={styles.hint}>JPEG, PNG или WebP до 12 МБ. Для чёткой обложки лучше горизонтальный оригинал от 2400 px; минимум — 1200 × 480 px.</p>
        <div className={styles.periods} role="group" aria-label="Подборки по времени суток">
          <button type="button" aria-pressed={periodFilter === "all"} onClick={() => setPeriodFilter("all")}><strong>Все фотографии</strong><small>Вся подборка</small></button>
          {dayPeriods.map(period => { const count = enabled.filter(photo => photo.period === period).length; return <button key={period} type="button" aria-pressed={periodFilter === period} onClick={() => { setPeriodFilter(period); const first = draft.photos.find(p => p.period === period); if (first) setPreviewId(first.id); }}><strong>{periodDetails[period].label} · {count}</strong><small>{periodDetails[period].hours}</small></button>; })}
        </div>
        <p className={styles.hint}>Время Кинешмы (МСК, UTC+3). Если подборка пуста, показываются стандартные фотографии этого времени суток. Переключение темы не меняет расписание.</p>
        <div className={styles.photos}>
          {draft.photos.map((photo, index) => periodFilter !== "all" && photo.period !== periodFilter ? null : <section key={photo.id} className={`${styles.card} ${!photo.enabled ? styles.disabled : ""}`} aria-label={`Фотография ${index + 1}`}>
            <button type="button" className={styles.thumbnail} onClick={() => setPreviewId(photo.id)} aria-label={`Показать кадрирование фото ${index + 1}`}><CityPhoto photo={photo} sizes="(max-width: 600px) 100vw, 240px" /><span>{index + 1}</span></button>
            <div className={styles.fields}>
              <div className={styles.cardHead}><label className={styles.check}><input type="checkbox" checked={photo.enabled} onChange={e => updatePhoto(photo.id, { enabled: e.target.checked })} /> Показывать в обложке</label><div className={styles.actions}>
                <button type="button" aria-label={`Поднять фото ${index + 1}`} disabled={index === 0} onClick={() => reorder(index, -1)}>↑</button><button type="button" aria-label={`Опустить фото ${index + 1}`} disabled={index === draft.photos.length - 1} onClick={() => reorder(index, 1)}>↓</button><button type="button" className={styles.remove} onClick={() => remove(photo.id)}>Убрать</button>
              </div></div>
              <label>Когда показывать<select value={photo.period} onChange={event => updatePhoto(photo.id, { period: event.target.value as DayPeriod })}>{dayPeriods.map(period => <option key={period} value={period}>{periodDetails[period].label} · {periodDetails[period].hours} МСК</option>)}</select></label>
              <label>Подпись на обложке<input value={photo.caption} maxLength={100} onChange={e => updatePhoto(photo.id, { caption: e.target.value })} placeholder="Например: Вечер на Волжском бульваре" /></label>
              <label>Что изображено на фото<input value={photo.alt} minLength={3} maxLength={220} required onChange={e => updatePhoto(photo.id, { alt: e.target.value })} /></label>
              <div className={styles.position}><label>Кадр по горизонтали <input type="range" min="0" max="100" value={photo.focalX} onChange={e => { setPreviewId(photo.id); updatePhoto(photo.id, { focalX: Number(e.target.value) }); }} /></label><label>Кадр по вертикали <input type="range" min="0" max="100" value={photo.focalY} onChange={e => { setPreviewId(photo.id); updatePhoto(photo.id, { focalY: Number(e.target.value) }); }} /></label></div>
              {photo.builtin ? <p className={styles.hint}><a href={photo.creditUrl} target="_blank" rel="noopener noreferrer">{photo.credit}</a> · {photo.width} × {photo.height} px</p> : <div className={styles.position}><label>Автор фото (необязательно)<input value={photo.credit} maxLength={120} onChange={e => updatePhoto(photo.id, { credit: e.target.value })} /></label><label>Ссылка на источник (необязательно)<input type="url" placeholder="https://…" value={photo.creditUrl} maxLength={2048} onChange={e => updatePhoto(photo.id, { creditUrl: e.target.value })} /></label></div>}
            </div>
          </section>)}
        </div>
        {draft.photos.length < maxAppearancePhotos && defaultPhotos.some(p => !draft.photos.some(d => d.id === p.id)) && <div className={styles.defaults}><span>Из готовой подборки:</span>{defaultPhotos.filter(p => !draft.photos.some(d => d.id === p.id) && (periodFilter === "all" || p.period === periodFilter)).map(photo => <button key={photo.id} type="button" onClick={() => change({ photos: [...draft.photos, photo], sidebarPhotoId: draft.sidebarPhotoId || photo.id })}>{photo.caption} ＋</button>)}</div>}
        <section className={styles.settings}>
          <label>Смена фотографии<select value={draft.interval} onChange={e => change({ interval: Number(e.target.value) })}>{[5, 8, 12, 20, 30].map(value => <option key={value} value={value}>Каждые {value} секунд</option>)}</select><small>Останавливается при наведении и ручном листании.</small></label>
          <label>Предпочитаемое фото боковой карточки<select value={draft.sidebarPhotoId} onChange={e => change({ sidebarPhotoId: e.target.value })}>{!draft.photos.length && <option value="">Сначала добавьте фото</option>}{draft.photos.map((photo, index) => <option key={photo.id} value={photo.id}>{photo.caption || `Фотография ${index + 1}`}</option>)}</select><small>В своё время суток показывается выбранный снимок, в остальное — фото из текущей подборки.</small></label>
        </section>
      </fieldset>
      <div className={styles.savebar}><span role="status">{busy ? "Сохраняем фотографии…" : dirty ? "Есть несохранённые изменения" : "Все изменения сохранены"}</span><button type="button" className="adm-button adm-button-secondary" disabled={!dirty || busy} onClick={() => { setDraft(saved); setError(""); setSuccess(""); }}>Отменить изменения</button><button type="submit" className="adm-button adm-button-primary" disabled={!dirty || busy || !enabled.length}>Сохранить оформление</button></div>
    </form>
  </div>;
}
