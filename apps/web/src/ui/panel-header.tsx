import type { ReactNode } from 'react';

/** The name of the page, like a sign over a counter. What belongs to the whole page goes next to it, as blocks. */
export function PanelHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-stretch bg-mango">
      <h1 className="grow px-(--edge) pt-6 pb-5 font-display text-[clamp(3.25rem,5.5vw,4.5rem)] leading-[0.84]">
        {title}
      </h1>
      {children}
    </div>
  );
}
