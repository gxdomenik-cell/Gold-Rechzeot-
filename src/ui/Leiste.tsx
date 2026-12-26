import type { ReactNode } from 'react';

/** Schwebende Knöpfe über der Navigation. */
export const Leiste = ({ children }: { children: ReactNode }) => (
  <div className="leiste fixed inset-x-0 bottom-[calc(var(--nav)+1rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-xl gap-[min(0.5rem,2vw)] px-[min(1rem,4vw)]">{children}</div>
);
