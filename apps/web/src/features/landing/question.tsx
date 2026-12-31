import type { ReactNode } from 'react';

/** What people say at the counter, and the same in English. */
export function Question({ children, meaning }: { children: ReactNode; meaning: string }) {
  return (
    <>
      <h2 lang="fil" className="font-display text-(length:--question) leading-[0.84]">
        {children}
      </h2>
      <p className="mt-[0.5em] text-(length:--lead) font-semibold">{meaning}</p>
    </>
  );
}
