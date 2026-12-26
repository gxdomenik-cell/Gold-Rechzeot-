import type { ReactNode } from 'react';

/** Eigene Symbole, 24 × 24, Strichstärke 2. */
const PFADE = {
  woche: <><path d="M6 3h12v18l-6-4-6 4Z" /><path d="M9.5 8h5M9.5 12h5" /></>,
  rezepte: <><path d="M9 3c-2.500 0-4 2-4 4.500S6.500 12 9 12s4-2 4-4.500S11.500 3 9 3ZM9 12v9" /><path d="M17 3v18M17 13c2.500-1 3-7 0-10" /></>,
  einkauf: <><path d="M4 9h16l-1.800 11H5.800Z" /><path d="M8 9l3-6M16 9l-3-6M10 13v3.500M14 13v3.500" /></>,
  profil: <><circle cx={12} cy={8} r={4} /><path d="M4.500 21c.6-4.500 3.500-6.500 7.500-6.500s6.900 2 7.500 6.500" /></>,
  links: <path d="m14.500 5-7 7 7 7" />,
  rechts: <path d="m9.500 5 7 7-7 7" />,
  haken: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  zu: <path d="m6 6 12 12M18 6 6 18" />,
  mehr: <><circle cx={5} cy={12} r={1} /><circle cx={12} cy={12} r={1} /><circle cx={19} cy={12} r={1} /></>,
  fest: <><path d="M8 3h8l-1 7 3 4H6l3-4Z" /><path d="M12 14v7" /></>,
  neu: <><path d="M19.500 11A7.700 7.700 0 0 0 6 6.500L4 8.500M4.500 13A7.700 7.700 0 0 0 18 17.500l2-2" /><path d="M4 4v4.500h4.500M20 20v-4.500h-4.500" /></>,
  tausch: <path d="M7 4v15M3.500 15.500 7 19l3.500-3.500M17 20V5M13.500 8.500 17 5l3.500 3.500" />,
  herz: <path d="M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8.500 2.600c0 6.200-8.500 11.200-8.500 11.200Z" />,
  kochen: <><path d="M5 10h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4ZM2.500 12H5M19 12h2.500" /><path d="M9 6.500c-1-1 1-2 0-3.500M14 6.500c-1-1 1-2 0-3.500" /></>,
  uhr: <><circle cx={12} cy={12} r={8.500} /><path d="M12 7.500V12l3 2" /></>,
  suche: <><circle cx={10.500} cy={10.500} r={6.500} /><path d="m15.500 15.500 5 5" /></>,
  achtung: <><path d="M12 4 2.800 20h18.400Z" /><path d="M12 10v4.500M12 17.400v.1" /></>,
  kalender: <><rect x={3.5} y={5} width={17} height={15.5} rx={3.5} /><path d="M3.5 10h17M8 2.800v4M16 2.800v4" /></>,
  laden: <><path d="M4 10v8.500a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10" /><path d="M5 3.500h14l2 5.500a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" /></>,
  liste: <path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01" />,
  teilen: <><path d="M12 15V3.500M7.500 7.500 12 3l4.500 4.500" /><path d="M7 11H5.500v9.500h13V11H17" /></>,
  leute: <><circle cx={9} cy={8} r={3.5} /><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2 .8 3.200 2.600 3.500 5.500" /></>,
  start: <path d="M8 5.500v13l10.500-6.500Z" fill="currentColor" />,
  info: <><circle cx={12} cy={12} r={9} /><path d="M12 11v5.500M12 7.500v.1" /></>,
} satisfies Record<string, ReactNode>;

export type Symbolname = keyof typeof PFADE;

export const Symbol = ({ name, className = 'size-6' }: { name: Symbolname; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
    {PFADE[name]}
  </svg>
);
