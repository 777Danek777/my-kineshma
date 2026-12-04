import Link from "next/link";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/ui/icon";
import { RiverLines } from "./river-lines";
import { communityUrl } from "@/lib/demo-content";
import { InstallAppButton } from "@/components/install-app-button";

export function CommunityFooter({
  onAbout,
}: {
  onAbout?: () => void;
}) {
  return (
    <footer className="cm-footer">
      <RiverLines className="cm-footer-river" />
      <div className="cm-container">
        <div className="cm-footer-top">
          <div>
            <Link href="/" className="brand-link">
              <Brand compact />
            </Link>
            <p>
              Здесь всё, чем живёт город.
              <br />И люди, которым он дорог.
            </p>
          </div>
          <div className="cm-footer-links">
            <strong>Наше сообщество</strong>
            {onAbout ? (
              <button onClick={onAbout}>О проекте</button>
            ) : (
              <Link href="/">Лента города</Link>
            )}
            <Link href="/suggest-news">Предложить публикацию</Link>
            <Link href="/photo-credits">Авторы фотографий</Link>
          </div>
          <div className="cm-footer-links">
            <strong>Остаёмся на связи</strong>
            <a
              href={communityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cm-vk-link"
            >
              <Icon name="vk" size={22} />
              my_kineshma
              <Icon name="external" size={14} />
            </a>
            <InstallAppButton />
            <Link href="/admin" prefetch={false}>Кабинет редакции</Link>
          </div>
        </div>
        <div className="cm-footer-bottom">
          <span>© Моя Кинешма · Город. Люди. События.</span>
          <span>
            Истории жителей. Знакомые места. Наше городское сообщество.
          </span>
        </div>
      </div>
    </footer>
  );
}
