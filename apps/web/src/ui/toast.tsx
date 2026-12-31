'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export interface Toast {
  message: string;
  /** Warnings and errors stay until they are closed. */
  tone?: 'warning' | 'error';
  action?: { label: string; run: () => void };
}

const SHOWN_FOR = 8000;
const TONES = { plain: 'bg-ink text-white', warning: 'bg-amber text-white', error: 'bg-red text-white' };

const ToastContext = createContext<(toast: Toast) => void>(() => {});

/** Says what just happened, with a way back. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast & { id: number }>();
  const [held, setHeld] = useState(false);
  const show = useCallback((next: Toast) => setToast((last) => ({ ...next, id: (last?.id ?? 0) + 1 })), []);
  const hide = () => {
    setToast(undefined);
    setHeld(false);
  };

  useEffect(() => {
    if (!toast || toast.tone || held) return;
    const timer = setTimeout(() => setToast(undefined), SHOWN_FOR);
    return () => clearTimeout(timer);
  }, [toast, held]);

  const button = 'rounded px-3 py-1.5 font-semibold outline-white hover:bg-white/15';
  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-10 flex justify-center px-4">
        {toast && (
          <div
            key={toast.id}
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            className={`toast pointer-events-auto flex items-center gap-2 rounded-lg py-2 pr-2 pl-4 shadow-lg ${TONES[toast.tone ?? 'plain']}`}
          >
            <p className="py-1">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  hide();
                  toast.action?.run();
                }}
                className={`${button} underline underline-offset-4`}
              >
                {toast.action.label}
              </button>
            )}
            <button type="button" onClick={hide} className={button}>
              Close
            </button>
          </div>
        )}
      </div>
    </ToastContext>
  );
}
