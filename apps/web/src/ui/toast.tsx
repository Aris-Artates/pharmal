'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Icon } from './icon';

export interface Toast {
  message: string;
  /** Warnings and errors stay until they are closed. */
  tone?: 'warning' | 'error';
  action?: { label: string; run: () => void };
}

const SHOWN_FOR = 8000;
const TONES = { plain: 'bg-ink', warning: 'bg-amber', error: 'bg-red' };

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

  return (
    <ToastContext value={show}>
      {children}
      {/* A band along the bottom of the window, beside the menu. */}
      <div role="status" className="fixed right-0 bottom-0 left-(--menu) z-10">
        {toast && (
          <div
            key={toast.id}
            onPointerEnter={() => setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            className={`rise flex items-stretch text-lg leading-tight font-semibold text-white ${TONES[toast.tone ?? 'plain']}`}
          >
            <p className="flex min-h-16 grow items-center px-(--edge) py-3">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  hide();
                  toast.action?.run();
                }}
                className="bg-mango px-(--edge) font-bold text-ink -outline-offset-6 outline-ink hover:bg-white"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Close"
              onClick={hide}
              className="grid w-16 shrink-0 place-items-center -outline-offset-6 outline-white hover:bg-white/15"
            >
              <Icon name="close" className="size-6" />
            </button>
          </div>
        )}
      </div>
    </ToastContext>
  );
}
