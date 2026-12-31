import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './portal.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'PharmaL for pharmacies', template: '%s · PharmaL' },
  description: 'Keep your branches, prices and stock up to date.',
};

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="portal">
      <Providers>{children}</Providers>
    </div>
  );
}
