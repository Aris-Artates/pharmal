import type { ReactNode } from 'react';
import { PortalShell } from '@/features/session/portal-shell';

export default function SignedInLayout({ children }: { children: ReactNode }) {
  return <PortalShell>{children}</PortalShell>;
}
