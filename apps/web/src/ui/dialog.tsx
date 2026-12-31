'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

interface DialogProps {
  title: string;
  /** Called after Escape, the close button, or `form method="dialog"`. Stop rendering the dialog then. */
  onClose: () => void;
  children: ReactNode;
}

/** Open for as long as it is rendered. The browser keeps the focus inside and hides the page behind. */
export function Dialog({ title, onClose, children }: DialogProps) {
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
      className="dialog m-auto w-full max-w-lg rounded-xl bg-white p-0 text-ink backdrop:bg-ink/50"
    >
      <div className="flex items-center justify-between gap-4 pt-4 pr-3 pl-5">
        <h2 id={titleId} className="text-xl font-bold">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
          className="grid size-11 place-items-center rounded-md hover:bg-ground"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5 stroke-current"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div className="px-5 pt-3 pb-5">{children}</div>
    </dialog>
  );
}
