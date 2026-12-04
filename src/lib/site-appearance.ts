import { type DayPeriod } from "./city-time";

export const maxAppearancePhotos = 32;
export const maxPhotosPerPeriod = 8;
export type PhotoSettings = {
  id: string;
  alt: string;
  caption: string;
  credit: string;
  creditUrl: string;
  enabled: boolean;
  focalX: number;
  focalY: number;
  period: DayPeriod;
};

export type SitePhoto = PhotoSettings & { src: string; width: number; height: number; builtin: boolean; retainOriginal?: boolean };
export type SiteAppearance = { photos: SitePhoto[]; sidebarPhotoId: string; interval: number; version: number };

// Curated wide views; archived IDs remain readable for previously saved settings.
export const defaultPhotos: SitePhoto[] = [
  {
    "id": "river-boulevard",
    "src": "/images/cover-river-boulevard.webp",
    "width": 2288,
    "height": 1712,
    "builtin": true,
    "alt": "Тихая Волга у бульвара — Кинешма и Волга",
    "caption": "Тихая Волга у бульвара",
    "credit": "Alexander Kochanov · CC BY 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:%D0%9A%D0%B8%D0%BD%D0%B5%D1%88%D0%B5%D0%BC%D1%81%D0%BA%D0%B8%D0%B9_%D0%B1%D1%83%D0%BB%D1%8C%D0%B2%D0%B0%D1%80_-_panoramio.jpg",
    "enabled": true,
    "focalX": 55,
    "focalY": 48,
    "period": "morning"
  },
  {
    "id": "volga-bank",
    "src": "/images/cover-volga-bank.webp",
    "width": 2592,
    "height": 1944,
    "builtin": true,
    "alt": "Над волжскими берегами — Кинешма и Волга",
    "caption": "Над волжскими берегами",
    "credit": "insider51 · CC BY-SA 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:%D0%92%D0%B8%D0%B4_%D0%BD%D0%B0_%D0%92%D0%BE%D0%BB%D0%B3%D1%83_-_panoramio_(5).jpg",
    "enabled": true,
    "focalX": 50,
    "focalY": 45,
    "period": "morning"
  },
  {
    "id": "riverboat",
    "src": "/images/cover-riverboat.webp",
    "width": 1920,
    "height": 1080,
    "builtin": true,
    "alt": "Первые рейсы на Волге — Кинешма и Волга",
    "caption": "Тихий ход по Волге",
    "credit": "A-DIR · CC BY 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:%D0%A0.%D0%92%D0%BE%D0%BB%D0%B3%D0%B0_-_panoramio_(1).jpg",
    "enabled": true,
    "focalX": 60,
    "focalY": 72,
    "period": "morning"
  },
  {
    "id": "sunny-square",
    "src": "/images/cover-sunny-square.webp",
    "width": 3200,
    "height": 1095,
    "builtin": true,
    "alt": "Солнечная панорама Базарной площади и исторических зданий Кинешмы",
    "caption": "Солнце над старым городом",
    "credit": "Alexander Ryzhkov · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Панорама_городской_площади.jpg",
    "enabled": true,
    "focalX": 55,
    "focalY": 43,
    "period": "day"
  },
  {
    "id": "summer-promenade",
    "src": "/images/cover-summer-promenade.webp",
    "width": 3200,
    "height": 2400,
    "builtin": true,
    "alt": "На прогулку по набережной — Кинешма и Волга",
    "caption": "На прогулку по набережной",
    "credit": "TarinovaMaria · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:%D0%92%D0%BE%D0%BB%D0%B6%D1%81%D0%BA%D0%B8%D0%B9_%D0%B1%D1%83%D0%BB%D1%8C%D0%B2%D0%B0%D1%80,%D0%B2%D0%B8%D0%B4_%D0%BD%D0%B0_%D0%BD%D0%B0%D0%B1%D0%B5%D1%80%D0%B5%D0%B6%D0%BD%D1%83%D1%8E.jpg",
    "enabled": true,
    "focalX": 60,
    "focalY": 60,
    "period": "day"
  },
  {
    "id": "volga-clouds",
    "src": "/images/cover-volga-clouds.webp",
    "width": 3200,
    "height": 2400,
    "builtin": true,
    "alt": "Большая Волга и летнее небо — Кинешма и Волга",
    "caption": "Большая Волга и летнее небо",
    "credit": "TarinovaMaria · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:%D0%92%D0%BE%D0%BB%D0%B6%D1%81%D0%BA%D0%B8%D0%B9_%D0%B1%D1%83%D0%BB%D1%8C%D0%B2%D0%B0%D1%80_%D0%B2%D0%B8%D0%B4_%D0%BD%D0%B0_%D0%92%D0%BE%D0%BB%D0%B6%D1%81%D0%BA%D0%B8%D0%B5_%D0%BF%D1%80%D0%BE%D1%81%D1%82%D0%BE%D1%80%D1%8B.jpg",
    "enabled": true,
    "focalX": 55,
    "focalY": 58,
    "period": "day"
  },
  {
    "id": "panorama",
    "src": "/images/cover-panorama.webp",
    "width": 3200,
    "height": 2133,
    "builtin": true,
    "alt": "Исторический центр Кинешмы и речная набережная с высоты",
    "caption": "Кинешма с высоты",
    "credit": "voda.gov.ru · CC BY 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:View_of_Kineshma.jpg",
    "enabled": true,
    "focalX": 60,
    "focalY": 65,
    "period": "day"
  },
  {
    "id": "volga-dusk",
    "src": "/images/cover-volga-dusk.webp",
    "width": 2288,
    "height": 1712,
    "builtin": true,
    "alt": "Летний вечер на Волге в окрестностях Кинешмы",
    "caption": "Тихий вечер на Волге",
    "credit": "Alexander Kochanov · CC BY 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:%D0%98%D1%8E%D0%BB%D1%8C%D1%81%D0%BA%D0%B8%D0%B9_%D0%B2%D0%B5%D1%87%D0%B5%D1%80,%D0%BD%D0%B0_%D0%92%D0%BE%D0%BB%D0%B3%D0%B5._July_evening,_on_Volga._-_panoramio.jpg",
    "enabled": true,
    "focalX": 50,
    "focalY": 55,
    "period": "evening"
  },
  {
    "id": "sunset",
    "src": "/images/cover-sunset.webp",
    "width": 3200,
    "height": 2130,
    "builtin": true,
    "alt": "Закат над Волгой и беседка на Волжском бульваре в Кинешме",
    "caption": "Вечер на Волжском бульваре",
    "credit": "Aksencha · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:БульварАф.JPG",
    "enabled": true,
    "focalX": 50,
    "focalY": 65,
    "period": "evening"
  },
  {
    "id": "evening-skyline",
    "src": "/images/cover-evening-skyline.jpg",
    "width": 900,
    "height": 675,
    "builtin": true,
    "retainOriginal": true,
    "alt": "Город в последних лучах — Кинешма",
    "caption": "Город в последних лучах",
    "credit": "andrey_sh · FotoTerra",
    "creditUrl": "https://fototerra.ru/photo-page/Russia/Kineshma/146471",
    "enabled": true,
    "focalX": 55,
    "focalY": 65,
    "period": "evening"
  },
  {
    "id": "night-bridge",
    "src": "/images/cover-night-bridge.jpg",
    "width": 900,
    "height": 675,
    "builtin": true,
    "retainOriginal": true,
    "alt": "Никольский мост в огнях — Кинешма",
    "caption": "Никольский мост в огнях",
    "credit": "andrey_sh · FotoTerra",
    "creditUrl": "https://fototerra.ru/photo-page/Russia/Kineshma/146452",
    "enabled": true,
    "focalX": 55,
    "focalY": 18,
    "period": "night"
  },
  {
    "id": "night-lamps",
    "src": "/images/cover-night-lamps.jpg",
    "width": 900,
    "height": 675,
    "builtin": true,
    "retainOriginal": true,
    "alt": "Огни Волжского бульвара — Кинешма",
    "caption": "Огни Волжского бульвара",
    "credit": "andrey_sh · FotoTerra",
    "creditUrl": "https://fototerra.ru/photo-page/Russia/Kineshma/146470",
    "enabled": true,
    "focalX": 55,
    "focalY": 48,
    "period": "night"
  },
  {
    "id": "night-reflections",
    "src": "/images/cover-night-reflections.jpg",
    "width": 900,
    "height": 675,
    "builtin": true,
    "retainOriginal": true,
    "alt": "Ночные отражения на Волге — Кинешма",
    "caption": "Ночные отражения на Волге",
    "credit": "andrey_sh · FotoTerra",
    "creditUrl": "https://fototerra.ru/photo-page/Russia/Kineshma/146468",
    "enabled": true,
    "focalX": 55,
    "focalY": 40,
    "period": "night"
  },
  {
    "id": "night-city",
    "src": "/images/cover-night-city.webp",
    "width": 3200,
    "height": 2130,
    "builtin": true,
    "alt": "Ночная Кинешма: освещённые соборы, огни города и зимняя дорога",
    "caption": "Когда зажигаются огни",
    "credit": "Alexander Ryzhkov · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Ночная_Кинешма.JPG",
    "enabled": true,
    "focalX": 60,
    "focalY": 47,
    "period": "night"
  }
];

const archivedPhotos: SitePhoto[] = [
  {
    "id": "port-sunset",
    "src": "/images/cover-port-sunset.webp",
    "width": 1920,
    "height": 1080,
    "builtin": true,
    "alt": "Закат у Никольского моста — Кинешма и Волга",
    "caption": "Закат у Никольского моста",
    "credit": "A-DIR · CC BY 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:%D0%97%D0%B0%D0%BA%D0%B0%D1%82,_%D0%B2%D0%B8%D0%B4_%D1%81_%D0%9D%D0%B8%D0%BA%D0%BE%D0%BB%D1%8C%D1%81%D0%BA%D0%BE%D0%B3%D0%BE_%D0%BC%D0%BE%D1%81%D1%82%D0%B0_-_panoramio.jpg",
    "enabled": false,
    "focalX": 45,
    "focalY": 40,
    "period": "evening"
  },
  {
    "id": "gazebo",
    "src": "/images/cover-gazebo.webp",
    "width": 3200,
    "height": 2133,
    "builtin": true,
    "alt": "Деревянная беседка на Волжском бульваре на фоне Волги",
    "caption": "Знакомое место. Любимый город.",
    "credit": "Юрий Головин · CC BY-SA 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Besedka_bulvar_Kineshma.JPG",
    "enabled": false,
    "focalX": 50,
    "focalY": 43,
    "period": "morning"
  },
  {
    "id": "boulevard",
    "src": "/images/cover-boulevard.webp",
    "width": 3200,
    "height": 2133,
    "builtin": true,
    "alt": "Волга, тенистая аллея и беседка на Волжском бульваре в Кинешме",
    "caption": "Прогулка вдоль Волги",
    "credit": "Юрий Головин · CC BY-SA 3.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Volga_bulvar_kineshma.JPG",
    "enabled": false,
    "focalX": 50,
    "focalY": 55,
    "period": "morning"
  },
  {
    "id": "morning-mist",
    "src": "/images/cover-morning-mist.webp",
    "width": 3200,
    "height": 2400,
    "builtin": true,
    "alt": "Соборный ансамбль Кинешмы в лёгкой дымке",
    "caption": "Тихий город в дымке",
    "credit": "Alexander Ryzhkov · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Собор_в_тумане.JPG",
    "enabled": false,
    "focalX": 55,
    "focalY": 44,
    "period": "morning"
  },
  {
    "id": "evening-river",
    "src": "/images/cover-evening-river.webp",
    "width": 3188,
    "height": 2390,
    "builtin": true,
    "alt": "Кинешма с противоположного берега Волги в мягком вечернем свете",
    "caption": "Город в вечернем свете",
    "credit": "Alexander Ryzhkov · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Кинешма._Вид_с_заволжского_берега.jpg",
    "enabled": false,
    "focalX": 55,
    "focalY": 55,
    "period": "evening"
  },
  {
    "id": "night-cathedral",
    "src": "/images/cover-night-cathedral.webp",
    "width": 2448,
    "height": 3264,
    "builtin": true,
    "alt": "Золотая ночная подсветка Троицкого собора в Кинешме",
    "caption": "Троицкий собор в ночном свете",
    "credit": "Alexander Ryzhkov · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Троицкий_собор_ночью.JPG",
    "enabled": false,
    "focalX": 50,
    "focalY": 44,
    "period": "night"
  },
  {
    "id": "night-church",
    "src": "/images/cover-night-church.webp",
    "width": 3200,
    "height": 2130,
    "builtin": true,
    "alt": "Благовещенская церковь Кинешмы с подсветкой на фоне ночного неба",
    "caption": "Благовещенская церковь ночью",
    "credit": "Alexander Ryzhkov · CC BY-SA 4.0",
    "creditUrl": "https://commons.wikimedia.org/wiki/File:Благовещенская_церковь._Ночь.JPG",
    "enabled": false,
    "focalX": 55,
    "focalY": 16,
    "period": "night"
  }
];
export const photoLibrary: SitePhoto[] = [...defaultPhotos, ...archivedPhotos];

export const defaultAppearance: SiteAppearance = { photos: defaultPhotos, sidebarPhotoId: "river-boulevard", interval: 8, version: 1 };
export function photoSettings(photo: SitePhoto): PhotoSettings {
  const { id, alt, caption, credit, creditUrl, enabled, focalX, focalY, period } = photo;
  return { id, alt, caption, credit, creditUrl, enabled, focalX, focalY, period };
}

/** An empty period uses only matching stock photos, never another time of day. */
export function photosForPeriod(appearance: SiteAppearance, period: DayPeriod): SitePhoto[] {
  const selected = appearance.photos.filter(p => p.enabled && p.period === period);
  return selected.length ? selected : defaultPhotos.filter(p => p.enabled && p.period === period);
}
export function sidebarPhotoForPeriod(appearance: SiteAppearance, period: DayPeriod): SitePhoto {
  return appearance.photos.find(p => p.id === appearance.sidebarPhotoId && p.period === period) ?? photosForPeriod(appearance, period)[0];
}
