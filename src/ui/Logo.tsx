import { APP } from '../config/app';

/** Eigenes Zeichen: ein Löffel auf einem Lesezeichen. */
export const Logo = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 96 112" aria-hidden className={className}>
    <path d="M18 0h60a18 18 0 0 1 18 18v88a6 6 0 0 1-9.200 5L48 88 9.200 111A6 6 0 0 1 0 106V18A18 18 0 0 1 18 0Z" fill="#D8F654" />
    <ellipse cx={48} cy={33} rx={16} ry={20} fill="#143426" />
    <path d="M41 24c2-4.500 6-6.500 9.500-6" fill="none" stroke="#D8F654" strokeWidth={4} strokeLinecap="round" />
    <rect x={43.500} y={46} width={9} height={33} rx={4.500} fill="#143426" />
  </svg>
);

export const Schriftzug = () => (
  <span className="flex items-center gap-2 text-[min(1.375rem,8vw)] leading-none whitespace-nowrap font-extrabold tracking-[-0.045em] text-limette"><Logo className="h-[1.25em] w-auto" />{APP.name}</span>
);
