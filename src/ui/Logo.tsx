/** Eigenes Zeichen: ein Löffel als Lesezeichen auf dem Wochenband. */
export const Logo = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 96 120" aria-hidden className={className}>
    <path d="M8 0h80v120L48 96 8 120Z" fill="#2F6B4F" />
    <ellipse cx={48} cy={34} rx={17} ry={22} fill="#F7F5EF" />
    <ellipse cx={48} cy={32} rx={10.500} ry={14.500} fill="#D9432F" />
    <rect x={44} y={52} width={8} height={34} rx={4} fill="#F7F5EF" />
  </svg>
);
