import { useId } from "react";

/** The МК monogram forms the pavilion's columns above a single Volga wave. */
export function BrandMark({ className = "brand-mark", size = 48 }: { className?: string; size?: number }) {
  const gradient = `brand-sunrise-${useId().replace(/:/g, "")}`;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs><linearGradient id={gradient} x1="7" y1="4" x2="57" y2="64" gradientUnits="userSpaceOnUse"><stop stopColor="#F8DBB5" /><stop offset="1" stopColor="#EDAA70" /></linearGradient></defs>
      <rect width="64" height="64" rx="19" fill={`url(#${gradient})`} />
      <rect x=".75" y=".75" width="62.5" height="62.5" rx="18.25" stroke="#FFF8E9" strokeOpacity=".55" strokeWidth="1.5" />
      <circle cx="47" cy="16" r="8" fill="#FFF8E9" />
      <path d="M16 28c3-7 8-11 15-11s13 4 17 11H16Z" fill="#2D2E31" />
      <path d="M31 12v5M14 30h36" stroke="#2D2E31" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M18 46V34l6.5 7L31 34v12M37 34v12m10-12-10 6 11 6" stroke="#2D2E31" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 49h35" stroke="#2D2E31" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 54c6-4 11 4 17 0s11-2 16 0" stroke="#2D2E31" strokeOpacity=".65" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand${compact ? " brand--compact" : ""}`}>
      <BrandMark />
      <span className="brand-wordmark">
        Моя Кинешма<span className="brand-tagline">ГОРОД. ЛЮДИ. СОБЫТИЯ.</span>
      </span>
    </span>
  );
}
