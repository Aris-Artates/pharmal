import type { ReactNode } from 'react';

const TONES = {
  green: 'bg-green-tint text-green-dark',
  amber: 'bg-amber-tint text-amber',
  red: 'bg-red-tint text-red',
  plain: 'bg-ground text-soft',
};

export function Badge({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  );
}
