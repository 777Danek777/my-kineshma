import type { Metadata } from "next";
import Link from "next/link";
import { CommunityHeader } from "@/components/community/community-header";
import { CommunityFooter } from "@/components/community/community-footer";
import { photoCredits } from "@/lib/photo-credits";
import { getPublicAppearance } from "@/server/settings/appearance";
import styles from "./photo-credits.module.css";
import "../community.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Авторы фотографий — Моя Кинешма" };

export default async function PhotoCreditsPage() {
  const appearance = await getPublicAppearance();
  const custom = appearance.photos.filter(photo => !photo.builtin && photo.enabled && (photo.credit || photo.creditUrl));
  return <div className="community-site">
    <CommunityHeader />
    <main className={`cm-container ${styles.main}`}>
      <Link href="/" className={styles.back}>← К ленте города</Link>
      <div className={styles.intro}>
        <p className={styles.eyebrow}>КИНЕШМА В ОБЪЕКТИВЕ</p>
        <h1>Авторы фотографий</h1>
        <p>Лица города, волжские берега и знакомые места — глазами фотографов. Здесь собраны авторы, источники и условия использования снимков из оформления сайта.</p>
        <p className={styles.note}>Архивные фотографии иллюстрируют город. Дата снимка не означает дату события в публикации.</p>
      </div>
      <div className={styles.grid}>
        {photoCredits.map((credit, index) => <article key={credit.sourceUrl} className={styles.card} id={`photo-${index + 1}`}>
          {/* Preserve the original image presentation on the attribution page. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <a href={credit.preview} target="_blank" rel="noopener noreferrer" className={styles.imageLink} aria-label={`Открыть фотографию: ${credit.description}`}><img src={credit.preview} alt={credit.description} loading="lazy" width="640" height="420" /></a>
          <div className={styles.body}>
            <h2>{credit.description.replace(/; (исходник|оригинал).*$/, "")}</h2>
            <p className={styles.author}>{credit.author}</p>
            <p className={styles.sourceTitle}>В источнике: {credit.sourceTitle}</p>
            <div className={styles.links}>
              <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer">Источник и автор ↗</a>
              {credit.licenseUrl ? <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer">{credit.license} ↗</a> : <span>{credit.license}</span>}
            </div>
            <p className={styles.note}>{credit.restricted
              ? "Автор разрешает размещение неизменённых фотографий с указанием его имени и ссылки на FotoTerra.ru. Здесь размещён исходный JPEG."
              : "Копия подготовлена для сайта: возможны уменьшение размера, сжатие и перевод в WebP. В обложке показывается выбранная область кадра. Для размещённой здесь версии действует указанная лицензия."}</p>
            <details><summary>Файлы на сайте</summary><ul>{credit.files.map(file => <li key={file}><a href={`/images/${file}`} target="_blank" rel="noopener noreferrer">{file}</a></li>)}</ul></details>
          </div>
        </article>)}
        {custom.map(photo => <article key={photo.id} className={styles.card}>
          <div className={styles.body}><h2>{photo.caption || photo.alt}</h2><p className={styles.author}>{photo.credit}</p>{photo.creditUrl && <a href={photo.creditUrl} target="_blank" rel="noopener noreferrer">Источник фотографии ↗</a>}</div>
        </article>)}
      </div>
      <p className={styles.footnote}>Условия относятся к соответствующим фотографиям. Подробные условия, включая ограничения и отказ от гарантий, доступны по ссылкам на лицензии и источники. <a href="/image-credits.txt">Текстовый список источников</a>.</p>
    </main>
    <CommunityFooter />
  </div>;
}
