'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './icon';

interface DialogProps {
  title: string;
  /** Called after Escape, the close button, or `form method="dialog"`. Stop rendering the dialog then. */
  onClose: () => void;
  /** For a short question, in the middle. Anything longer opens along the side, as tall as the window. */
  short?: boolean;
  children: ReactNode;
}

/** Open for as long as it is rendered. The browser keeps the focus inside and hides the page behind. */
export function Dialog({ title, onClose, short = false, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      // React's development mode closes and reopens it at once. That is not the user closing it.
      onClose={() => !dialog.current?.open && onClose()}
      className={`max-w-none flex-col bg-white p-0 text-ink backdrop:bg-ink/60 open:flex ${
        short ? 'rise m-auto w-full sm:w-[30rem]' : 'slide mr-0 ml-auto h-dvh max-h-none w-full sm:w-[36rem]'
      }`}
    >
      <div className="flex shrink-0 items-stretch justify-between bg-mango">
        <h2 id={titleId} className="px-(--edge) pt-5 pb-4 font-display text-4xl leading-[0.88] text-balance">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
          className="grid w-16 shrink-0 place-items-center -outline-offset-6 outline-ink hover:bg-white"
        >
          <Icon name="close" className="size-6" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
    </dialog>
  );
}
