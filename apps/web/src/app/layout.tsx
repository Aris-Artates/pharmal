import '@fontsource-variable/atkinson-hyperlegible-next';
import '@fontsource/passion-one/latin-700.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(new URL(siteUrl).origin), // Next.js adds the rest of the address itself
  title: 'PharmaL: which pharmacy near you has it, and for how much',
  description: 'Find the medicine you need at a pharmacy nearby, and what it costs there.',
  openGraph: { siteName: 'PharmaL', type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
