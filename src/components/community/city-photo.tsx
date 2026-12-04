"use client";

import Image from "next/image";
import type { SitePhoto } from "@/lib/site-appearance";

export function CityPhoto({ photo, sizes, preload = false, onLoad, onError }: {
  photo: SitePhoto; sizes: string; preload?: boolean; onLoad?: () => void; onError?: () => void;
}) {
  return <Image
    src={photo.src} alt={photo.alt} fill sizes={sizes} quality={90} preload={preload}
    data-original={photo.retainOriginal || undefined}
    unoptimized={photo.retainOriginal}
    loader={photo.builtin ? undefined : ({ width }) => `${photo.src}?size=${width <= 640 ? 640 : width <= 1280 ? 1280 : 2560}`}
    style={{ objectPosition: `${photo.focalX}% ${photo.focalY}%` }}
    onLoad={onLoad} onError={onError}
  />;
}
