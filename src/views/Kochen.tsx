import { useEffect, useRef, useState } from 'react';
import { KATALOG } from '../data/katalog';
import { bleibtRoh, kochhinweise, ROHWARNUNG } from '../domain/texte';
import type { Rezept } from '../domain/typen';
import { zurueck } from '../store/haken';
import { ladeKochstand, merkeKochstand } from '../store/kochstand';
import { Blatt, Hinweis, Knopf, SymbolKnopf } from '../ui/bausteine';
import { Symbol } from '../ui/Symbol';
import { useDetail, Zutatenliste } from './Rezepte';

const WORT: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, eine: 1, 'eine halbe': 0.5, 'einer halben': 0.5 };
/** Erste Zeitangabe im Text, z. B. „20 Minuten“ oder „1 Stunde 40 Minuten“. Bei Spannen zählt der kleinere Wert, dann schaut man nach. */
export function dauerImText(text: string): number | undefined {
  const m = /(?<![a-zäöüß\d,])(\d+(?:,\d+)?|[½¼¾]|eine halbe|einer halben|eine)(?:\s*(?:[–-]|bis)\s*(?:\d+(?:,\d+)?|[½¼¾]))?\s*(?:(Min)|(?:Std\.?|Stunden?)(?:\s*(?:und\s*)?(\d+)\s*Min)?)/i.exec(text);
  if (!m) return undefined;
  const wert = WORT[m[1]!.toLowerCase()] ?? Number(m[1]!.replace(',', '.'));
  const n = m[2] ? wert : wert * 60 + Number(m[3] ?? 0);
  return n > 0 && n <= 360 ? n : undefined;
}

/** Bleibt über den Kochmodus hinaus offen, damit ein laufender Timer nach dem Zurückkommen noch klingeln kann. */
let ton: AudioContext | null = null;
/** Ton braucht einen Fingertipp, deshalb wird er vorher vorbereitet. */
function bereiteTon() {
  try { ton ??= new AudioContext(); void ton.resume(); } catch { /* dann ohne Ton */ }
}

const uhr = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function klingle() {
  navigator.vibrate?.([300, 150, 300, 150, 300]);
  if (!ton) return;
  for (let i = 0; i < 4; i++) {
    const o = ton.createOscillator();
    const g = ton.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.25, ton.currentTime + i * 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, ton.currentTime + i * 0.45 + 0.35);
    o.connect(g).connect(ton.destination);
    o.start(ton.currentTime + i * 0.45);
    o.stop(ton.currentTime + i * 0.45 + 0.4);
  }
}

/** Hält den Bildschirm an, solange gekocht wird. Kann das Gerät es nicht, passiert nichts. */
function useWach() {
  useEffect(() => {
    let sperre: { release: () => Promise<void> } | null = null;
    let weg = false;
    const an = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock?.request('screen').then((s) => { if (weg) void s.release(); else sperre = s; }, () => undefined);
    };
    an();
    document.addEventListener('visibilitychange', an);
    return () => {
      weg = true;
      document.removeEventListener('visibilitychange', an);
      void sperre?.release().catch(() => undefined);
    };
  }, []);
}

export function Kochen({ rezept, portionen }: { rezept: Rezept; portionen: number }) {
  const { detail, fehler, nochmal } = useDetail(rezept);
  const [gemerkt] = useState(() => ladeKochstand(rezept.id));
  const [nr, setNr] = useState(gemerkt.nr);
  const [zutatenOffen, setZutatenOffen] = useState(false);
  const [timer, setTimer] = useState(gemerkt.timer);
  const [beenden, setBeenden] = useState(false);
  useEffect(() => merkeKochstand(rezept.id, { nr, timer }), [rezept.id, nr, timer]);
  const [jetzt, setJetzt] = useState(() => Date.now());
  const ueberschrift = useRef<HTMLHeadingElement>(null);
  useWach();
  const rest = timer ? Math.max(0, Math.ceil((timer.ende - jetzt) / 1000)) : null;
  const laeuft = rest !== null && rest > 0;
  useEffect(() => {
    if (!laeuft) return;
    const i = setInterval(() => setJetzt(Date.now()), 250);
    return () => clearInterval(i);
  }, [laeuft]);
  const fertig = rest === 0;
  useEffect(() => { if (fertig) klingle(); }, [fertig]);
  // Nach dem Blättern liest ein Screenreader den neuen Schritt vor.
  useEffect(() => { if (detail) ueberschrift.current?.focus(); }, [nr, detail]);

  const faktor = portionen / rezept.portionen;
  const schritte = detail?.schritte.map((text) => ({ text, timerMin: dauerImText(text) }));

  if (!schritte) {
    return (
      <main className="mx-auto max-w-xl px-5 pt-[calc(1rem+env(safe-area-inset-top))]">
        <SymbolKnopf symbol="zu" titel="Kochen beenden" onClick={zurueck} className="mb-4 bg-blatt" />
        {fehler ? <Hinweis art="achtung" role="alert" titel="Das Rezept ließ sich nicht laden."><p>Prüf deine Internetverbindung.</p><Knopf onClick={nochmal}>Noch einmal</Knopf></Hinweis> : <p role="status" className="text-grau">Lädt …</p>}
      </main>
    );
  }
  const schritt = schritte[nr];
  const starte = (min: number) => {
    bereiteTon();
    const t = Date.now();
    setJetzt(t);
    setTimer({ ende: t + min * 60_000, schritt: nr });
  };
  return (
    <main onPointerDown={laeuft ? bereiteTon : undefined} className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <SymbolKnopf symbol="zu" titel="Kochen beenden" onClick={() => (laeuft ? setBeenden(true) : zurueck())} className="bg-blatt" />
        <p className="min-w-0 flex-1 truncate font-semibold">{rezept.titel}</p>
        <button type="button" onClick={() => setZutatenOffen(true)} className="min-h-11 rounded-full bg-blatt px-4 font-semibold">Zutaten</button>
      </div>
      <div aria-hidden className="mt-4 h-1.5 overflow-hidden rounded-full bg-linie">
        <div className="h-full rounded-full bg-kraut transition-[width]" style={{ width: `${((nr + 1) / (schritte.length + 1)) * 100}%` }} />
      </div>
      <div className="flex-1 py-8">
        {schritt ? (
          <>
            <h1 ref={ueberschrift} tabIndex={-1} className="font-sans text-base font-semibold text-kraut outline-none">Schritt {nr + 1} von {schritte.length}</h1>
            {nr === 0 && bleibtRoh(rezept) && <div className="mt-3 mb-6"><Hinweis art="achtung" titel="Hier bleibt Fleisch oder Fisch roh."><p>{ROHWARNUNG}</p></Hinweis></div>}
            <p className="mt-3 text-[1.625rem] leading-[1.35] font-medium hyphens-auto">{schritt.text}</p>
            {faktor !== 1 && /\d/.test(schritt.text) && <p className="mt-4 text-[0.9375rem] text-grau">Mengen im Text gelten für {rezept.portionen} Portionen. Umgerechnet stehen sie unter „Zutaten“.</p>}
            {schritt.timerMin && timer?.schritt !== nr && <Knopf art="zweit" symbol="uhr" className="mt-6" onClick={() => starte(schritt.timerMin!)}>Timer: {schritt.timerMin} Minuten</Knopf>}
          </>
        ) : (
          <>
            <h1 ref={ueberschrift} tabIndex={-1} className="text-4xl font-extrabold outline-none">Guten Appetit!</h1>
            <ul className="mt-5 list-disc space-y-2 pl-5 text-lg marker:text-rand">{kochhinweise(rezept, KATALOG).map((h) => <li key={h}>{h}</li>)}</ul>
          </>
        )}
      </div>
      {timer && (
        <div role={fertig ? 'alert' : undefined} className={`mb-3 flex items-center gap-3 rounded-full py-1.5 pr-1.5 pl-5 ${fertig ? 'bg-senf-hell' : 'bg-blatt'}`}>
          <Symbol name="uhr" className="size-5" />
          <span className="flex-1 font-semibold tabular-nums">{fertig ? `Zeit ist um (Schritt ${timer.schritt + 1})` : `${uhr(rest!)} für Schritt ${timer.schritt + 1}`}</span>
          <button type="button" onClick={() => setTimer(null)} className="min-h-11 rounded-full px-4 font-bold underline underline-offset-4">{fertig ? 'Okay' : 'Stopp'}</button>
        </div>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
        <Knopf art="zweit" disabled={nr === 0} onClick={() => setNr(nr - 1)}>Zurück</Knopf>
        {schritt ? <Knopf onClick={() => setNr(nr + 1)}>{nr === schritte.length - 1 ? 'Fertig' : 'Weiter'}</Knopf> : <Knopf onClick={() => { merkeKochstand(rezept.id, null); zurueck(); }}>Schließen</Knopf>}
      </div>
      <Blatt titel="Der Timer läuft noch" offen={beenden} onZu={() => setBeenden(false)}>
        <p>Er klingelt nur, solange der Kochmodus offen ist. Schritt und Timer bleiben gemerkt, wenn du später weitermachst.</p>
        <div className="mt-5 grid gap-2">
          <Knopf onClick={() => setBeenden(false)}>Weiterkochen</Knopf>
          <Knopf art="zweit" onClick={zurueck}>Trotzdem verlassen</Knopf>
        </div>
      </Blatt>
      <Blatt titel="Zutaten" offen={zutatenOffen} onZu={() => setZutatenOffen(false)}>
        <Zutatenliste zeilen={detail?.zutaten ?? []} faktor={faktor} />
      </Blatt>
    </main>
  );
}
