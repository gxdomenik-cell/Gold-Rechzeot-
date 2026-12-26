import type { ReactNode } from 'react';
import { zufall } from '../domain/zufall';
import type { Rezept } from '../domain/typen';

/**
 * Eigene, einfache Illustrationen nach Gerichtart, immer von oben gesehen.
 * Farben kommen aus dem Rezept, die Streuung aus der Rezept-ID. So sieht jedes Gericht anders aus.
 */
const TELLER = '#FBF8F0';
const RAND = '#E4DDCB';
const EISEN = '#3B423E';

interface Punkt { x: number; y: number; w: number; g: number }

/** Verteilt n Punkte mit Abstand in einem Kreis oder Rechteck. */
function streuung(n: number, rnd: () => number, passt: (x: number, y: number) => boolean, abstand: number): Punkt[] {
  const p: Punkt[] = [];
  for (let i = 0; i < 900 && p.length < n; i++) {
    const x = rnd() * 100;
    const y = rnd() * 100;
    if (passt(x, y) && p.every((q) => Math.hypot(q.x - x, q.y - y) > abstand)) p.push({ x, y, w: rnd() * 360, g: 0.85 + rnd() * 0.35 });
  }
  return p;
}
const imKreis = (cx: number, cy: number, r: number) => (x: number, y: number) => Math.hypot(x - cx, y - cy) < r;

const Stueck = ({ p, farbe, art }: { p: Punkt; farbe: string; art: number }) => {
  const t = `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.w.toFixed(0)}) scale(${p.g.toFixed(2)})`;
  if (art === 0) return <rect transform={t} x={-4.5} y={-3.5} width={9} height={7} rx={2} fill={farbe} />;
  if (art === 1) return <circle transform={t} r={3.4} fill={farbe} />;
  return <path transform={t} d="M-5 1.5C-3-4 3-4 5 1.5 2 0-2 0-5 1.5Z" fill={farbe} />;
};
const Blaettchen = ({ x, y, w = 0, farbe = '#5E9151' }: { x: number; y: number; w?: number; farbe?: string }) => (
  <path transform={`translate(${x} ${y}) rotate(${w})`} d="M0 0C4-6 11-6 14 0 11 6 4 6 0 0Z" fill={farbe} />
);

export function GerichtBild({ rezept, className = '' }: { rezept: Pick<Rezept, 'id' | 'bild'>; className?: string }) {
  const { typ, grund, akzente } = rezept.bild;
  const rnd = zufall(rezept.id);
  const farbe = (i: number) => akzente[i % akzente.length]!;
  const stuecke = (n: number, passt: (x: number, y: number) => boolean, abstand = 9) =>
    streuung(n, rnd, passt, abstand).map((p, i) => <Stueck key={i} p={p} farbe={farbe(i)} art={(i + Math.floor(i / akzente.length)) % 3} />);
  const teller = <><circle cx={50} cy={50} r={46} fill={RAND} /><circle cx={50} cy={50} r={44} fill={TELLER} /></>;

  let bild: ReactNode;
  switch (typ) {
    case 'pasta':
      bild = (
        <>
          {teller}
          <circle cx={50} cy={50} r={31} fill={grund} />
          <g fill="none" stroke="#00000022" strokeWidth={2} strokeLinecap="round">
            {[27, 21, 15].map((r, i) => <circle key={r} cx={50 + i} cy={50 - i} r={r} strokeDasharray={`${r * 2.4} ${r * 0.7}`} transform={`rotate(${rnd() * 360} 50 50)`} />)}
          </g>
          <path d="M35 47c1-10 13-15 21-11 9 1 13 9 9 16-1 9-12 13-19 9-8 1-14-6-11-14Z" fill={farbe(0)} />
          {stuecke(6, imKreis(50, 49, 13), 7)}
          <Blaettchen x={48} y={43} w={-30} farbe={akzente[2]} />
        </>
      );
      break;
    case 'suppe':
      bild = (
        <>
          <circle cx={50} cy={50} r={46} fill="#2F6B4F" />
          <circle cx={50} cy={50} r={38} fill="#24553E" />
          <circle cx={50} cy={50} r={36} fill={grund} />
          <path d="M30 52c6-14 22-19 33-10 8 8 0 19-10 16-8-3-5-12 2-11" fill="none" stroke={farbe(0)} strokeWidth={4.5} strokeLinecap="round" />
          {stuecke(7, (x, y) => imKreis(50, 50, 30)(x, y) && !imKreis(50, 48, 14)(x, y), 11)}
          <Blaettchen x={58} y={66} w={-20} farbe={akzente[1]} />
        </>
      );
      break;
    case 'curry':
      bild = (
        <>
          <circle cx={50} cy={50} r={46} fill="#E3A72F" />
          <circle cx={50} cy={50} r={38} fill="#C68D1F" />
          <circle cx={50} cy={50} r={36} fill={grund} />
          <path d="M20 30A36 36 0 0 1 80 30C70 46 34 50 20 30Z" fill="#FBF6E9" />
          {streuung(16, rnd, (x, y) => imKreis(50, 50, 31)(x, y) && y < 34, 5).map((p, i) => <rect key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.w})`} x={-2.4} y={-0.8} width={4.8} height={1.6} rx={0.8} fill="#E2D8BC" />)}
          {stuecke(11, (x, y) => imKreis(50, 50, 31)(x, y) && y > 48, 9)}
          <Blaettchen x={40} y={45} w={15} />
        </>
      );
      break;
    case 'pfanne':
      bild = (
        <>
          <rect x={66} y={-6} width={13} height={42} rx={6} transform="rotate(45 72 15)" fill={EISEN} />
          <circle cx={45} cy={55} r={41} fill={EISEN} />
          <circle cx={45} cy={55} r={35} fill="#2B312D" />
          <circle cx={45} cy={55} r={31} fill={grund} />
          {stuecke(17, imKreis(45, 55, 27), 9)}
        </>
      );
      break;
    case 'blech':
      bild = (
        <>
          <rect x={4} y={14} width={92} height={72} rx={9} fill="#8E958F" />
          <rect x={8} y={18} width={84} height={64} rx={6} fill="#F1EADB" />
          {streuung(9, rnd, (x, y) => x > 16 && x < 84 && y > 25 && y < 75, 15).map((p, i) => <path key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.w}) scale(1.35)`} d="M-7 3C-6-5 6-5 7 3 3 5-3 5-7 3Z" fill={grund} />)}
          {stuecke(13, (x, y) => x > 14 && x < 86 && y > 24 && y < 76, 10)}
        </>
      );
      break;
    case 'topf':
      bild = (
        <>
          <rect x={0} y={41} width={100} height={18} rx={8} fill="#A93320" />
          <circle cx={50} cy={50} r={42} fill="#C23823" />
          <circle cx={50} cy={50} r={36} fill="#8F2918" />
          <circle cx={50} cy={50} r={34} fill={grund} />
          {stuecke(16, imKreis(50, 50, 29), 9)}
        </>
      );
      break;
    case 'wrap':
      bild = (
        <>
          {teller}
          {[[36, 40, -28], [62, 60, -28]].map(([x, y, w], n) => (
            <g key={n} transform={`translate(${x} ${y}) rotate(${w})`}>
              <rect x={-26} y={-11} width={50} height={22} rx={10} fill={grund} />
              <path d="M-18-6h26M-10 5h24" stroke="#00000018" strokeWidth={3} strokeLinecap="round" />
              <ellipse cx={21} cy={0} rx={6.5} ry={11} fill="#FBF6E9" />
              <circle cx={20} cy={-5} r={3} fill={farbe(0)} /><circle cx={23} cy={1} r={3} fill={farbe(1)} /><circle cx={19} cy={5} r={2.8} fill={farbe(2)} />
            </g>
          ))}
        </>
      );
      break;
    case 'teller':
      bild = (
        <>
          {teller}
          <path d="M20 52c-1-18 14-32 31-31 17 0 30 12 29 28-1 18-15 31-31 30-16 0-28-11-29-27Z" fill={grund} />
          {stuecke(15, imKreis(50, 50, 25), 9.5)}
          <Blaettchen x={44} y={38} w={-15} farbe={akzente.includes('#5E9151') ? '#5E9151' : akzente[0]} />
        </>
      );
  }
  return <svg viewBox="0 0 100 100" aria-hidden className={className}>{bild}</svg>;
}

/** Zeichnung auf einer Kachel in der Farbe des Gerichts. */
export const Bildkachel = ({ rezept, className = '', bild = 'size-[90%]' }: { rezept: Pick<Rezept, 'id' | 'bild'>; className?: string; bild?: string }) => (
  <span className={`grid shrink-0 place-items-center overflow-hidden ${className}`} style={{ background: `color-mix(in oklab, ${rezept.bild.grund} 34%, var(--blatt))` }}>
    <GerichtBild rezept={rezept} className={bild} />
  </span>
);

/** Einfache Zeichnungen für Herd und Ofen. Gewählt leuchten sie. */
export function Geraetebild({ art, an }: { art: 'herd' | 'ofen'; an: boolean }) {
  const glut = an ? '#D8F654' : '#5C6A62';
  return (
    <svg viewBox="0 0 120 100" aria-hidden className="h-24 w-auto max-w-full">
      <rect x={8} y={4} width={104} height={92} rx={12} fill={RAND} />
      {art === 'herd' ? (
        <>
          <rect x={14} y={10} width={92} height={64} rx={8} fill="#143426" />
          {[[37, 28, 12], [83, 28, 9], [37, 56, 9], [83, 56, 12]].map(([x, y, r]) => <g key={`${x}${y}`} fill="none" stroke={glut} strokeWidth={2.5}><circle cx={x} cy={y} r={r} /><circle cx={x} cy={y} r={r! - 5} /></g>)}
          {[30, 50, 70, 90].map((x) => <circle key={x} cx={x} cy={85} r={4.5} fill="#143426" />)}
        </>
      ) : (
        <>
          {[28, 48].map((x) => <circle key={x} cx={x} cy={16} r={4.5} fill="#143426" />)}
          <rect x={66} y={11} width={36} height={10} rx={4} fill="#143426" />
          <rect x={14} y={28} width={92} height={62} rx={8} fill="#143426" />
          <rect x={26} y={33} width={68} height={5} rx={2.5} fill={TELLER} />
          <rect x={24} y={45} width={72} height={38} rx={5} fill={an ? '#D8F654' : '#33483E'} />
          <path d="M28 70h64" stroke="#143426" strokeWidth={3} strokeLinecap="round" />
          <path d="M42 68c0-12 36-12 36 0Z" fill={an ? '#C8803A' : '#5C6A62'} />
        </>
      )}
    </svg>
  );
}
