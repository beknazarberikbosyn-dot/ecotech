// One stroke family (1.75 px, round caps) drawn for Tamshy, plus map symbols for sources.
import type { SVGProps } from "react";
import type { SourceKind } from "../data/region";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 20, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

export const IconWell = (p: P) => (
  <Base {...p}>
    <path d="M4 10h16M6 10v10h12V10M8 10V5h8v5M12 5V3M10 14h4" />
  </Base>
);
export const IconMap = (p: P) => (
  <Base {...p}>
    <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14M15 6v14" />
  </Base>
);
export const IconArrow = (p: P) => (
  <Base {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Base>
);
export const IconBack = (p: P) => (
  <Base {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Base>
);
export const IconCamera = (p: P) => (
  <Base {...p}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Base>
);
export const IconGps = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </Base>
);
export const IconPrint = (p: P) => (
  <Base {...p}>
    <path d="M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z" />
  </Base>
);
export const IconCopy = (p: P) => (
  <Base {...p}>
    <path d="M9 9h11v11H9zM5 15H4V4h11v1" />
  </Base>
);
export const IconCheck = (p: P) => (
  <Base {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Base>
);
export const IconInfo = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6M12 7.5v.01" />
  </Base>
);
export const IconWarn = (p: P) => (
  <Base {...p}>
    <path d="M12 3l10 18H2zM12 10v5M12 18v.01" />
  </Base>
);
export const IconMenu = (p: P) => (
  <Base {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Base>
);
export const IconClose = (p: P) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Base>
);
export const IconFilter = (p: P) => (
  <Base {...p}>
    <path d="M8 3h8v4l-2 2v11h-4V9L8 7z" />
  </Base>
);
export const IconFlask = (p: P) => (
  <Base {...p}>
    <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 15h9" />
  </Base>
);
export const IconLetter = (p: P) => (
  <Base {...p}>
    <path d="M3 6h18v12H3zM3 7l9 6 9-6" />
  </Base>
);
export const IconTrash = (p: P) => (
  <Base {...p}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </Base>
);
export const IconWifiOff = (p: P) => (
  <Base {...p}>
    <path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5-2.7M19 13a10 10 0 0 0-3.3-2.2M2 9.5a15 15 0 0 1 4.2-2.6M22 9.5a15 15 0 0 0-11-3.4M12 20v.01" />
  </Base>
);

/** Map symbols for candidate sources, in the manner of a survey-sheet legend. */
export function SourceSymbol({ kind, size = 28 }: { kind: SourceKind; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 28 28", "aria-hidden": true } as const;
  switch (kind) {
    case "landfill":
      return (
        <svg {...common}>
          <path d="M3 22l6-10 5 6 4-5 7 9z" fill="url(#pat-waste)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case "wastewater":
      return (
        <svg {...common}>
          <circle cx="14" cy="14" r="10" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
          <circle cx="14" cy="14" r="5" fill="var(--aquifer)" />
        </svg>
      );
    case "industrial":
      return (
        <svg {...common}>
          <path d="M4 23V12l6 4v-4l6 4v-4l6 4V5h3v18z" fill="oklch(0.5 0.03 260)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case "farmland":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="22" height="18" fill="url(#pat-loam)" stroke="var(--ink)" strokeWidth="1.5" />
          <path d="M7 19v-6M12 19v-8M17 19v-6M22 19v-8" stroke="oklch(0.42 0.1 140)" strokeWidth="1.6" />
        </svg>
      );
    case "livestock":
      return (
        <svg {...common}>
          <path d="M4 23V12l10-7 10 7v11z" fill="var(--sand)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M10 23v-6h8v6" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
        </svg>
      );
  }
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="3" fill="var(--aquifer)" />
      <path d="M1 21h30" stroke="var(--loam)" strokeWidth="2.5" />
      <path d="M1 26h30" stroke="var(--loam)" strokeWidth="1.5" strokeDasharray="3 2" />
      <path d="M16 5c4 5.5 6 8.6 6 11.4a6 6 0 0 1-12 0C10 13.6 12 10.5 16 5z" fill="var(--paper)" />
      <circle cx="16" cy="16.6" r="1.8" fill="var(--stamp)" />
    </svg>
  );
}
