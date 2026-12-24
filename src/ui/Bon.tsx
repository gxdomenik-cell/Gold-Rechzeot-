import type { ReactNode } from 'react';

/** Kassenbon-Leiste über der Navigation. */
export const Bon = ({ children }: { children: ReactNode }) => (
  <div className="leiste fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mx-auto max-w-xl px-2 drop-shadow-[0_-2px_5px_rgb(0_0_0/0.16)]">
    <div className="abriss-oben bg-bon px-4 pt-4 pb-3">{children}</div>
  </div>
);
