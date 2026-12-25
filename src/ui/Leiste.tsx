import type { ReactNode } from 'react';

/** Feste Leiste über der Navigation. */
export const Leiste = ({ children }: { children: ReactNode }) => (
  <div className="leiste fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mx-auto max-w-xl px-3 pb-3">
    <div className="rounded-3xl bg-blatt px-5 py-3 shadow-[0_4px_24px_rgb(0_0_0/0.14)]">{children}</div>
  </div>
);
