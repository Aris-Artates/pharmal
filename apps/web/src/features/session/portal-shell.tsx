'use client';

import { ApiError, type Me } from '@pharmal/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { Logo } from '@/ui/logo';
import { LoadState } from '@/ui/load-state';
import { ToastProvider } from '@/ui/toast';
import { DemoStrip } from './demo-strip';

type Pharmacy = Me['pharmacies'][number];

const PharmacyContext = createContext<Pharmacy | null>(null);

/** The pharmacy being managed. Only for components inside PortalShell. */
export function usePharmacy(): Pharmacy {
  const pharmacy = useContext(PharmacyContext);
  if (!pharmacy) throw new Error('usePharmacy needs PortalShell above it');
  return pharmacy;
}

const PAGES = [
  { href: '/portal/inventory', label: 'Inventory' },
  { href: '/portal/branches', label: 'Branches' },
];

export function PortalShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const me = useQuery({ queryKey: ['me'], queryFn: api.me });
  const signedOut = me.error instanceof ApiError && me.error.status === 401;

  useEffect(() => {
    if (signedOut) router.replace('/portal/sign-in');
  }, [signedOut, router]);

  if (signedOut) return null;
  if (!me.data) return <LoadState query={me} label="Opening your pharmacy" />;

  const pharmacy = me.data.pharmacies[0];
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <Navigation me={me.data} pharmacy={pharmacy} />
      <div className="min-w-0">
        <DemoStrip />
        <main className="px-4 py-6 md:px-8 md:py-8">
          {pharmacy ? (
            <PharmacyContext value={pharmacy}>
              {pharmacy.status !== 'verified' && <NotLiveNotice pharmacy={pharmacy} />}
              <ToastProvider>{children}</ToastProvider>
            </PharmacyContext>
          ) : (
            <p>Your login is not linked to a pharmacy yet. Ask the owner to invite you.</p>
          )}
        </main>
      </div>
    </div>
  );
}

function Navigation({ me, pharmacy }: { me: Me; pharmacy: Pharmacy | undefined }) {
  const path = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const signOut = useMutation({
    mutationFn: api.signOut,
    onSuccess: () => {
      queryClient.clear();
      router.replace('/portal/sign-in');
    },
  });

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-line bg-white px-4 py-3 max-md:border-b md:sticky md:top-0 md:h-dvh md:flex-col md:items-stretch md:border-r md:px-5 md:py-7">
      <div>
        <Logo />
        <p className="mt-1 text-sm text-soft md:mt-6 md:text-base md:font-semibold md:text-ink">{pharmacy?.name}</p>
      </div>
      <nav className="order-last flex w-full gap-1 md:order-none md:flex-col">
        {PAGES.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={path.startsWith(href) ? 'page' : undefined}
            className="rounded-md px-3 py-2 font-semibold text-soft hover:bg-ground aria-[current=page]:bg-green-tint aria-[current=page]:text-green-dark"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto text-right md:mt-auto md:ml-0 md:text-left">
        <p className="max-md:hidden">{me.name}</p>
        <button
          type="button"
          onClick={() => signOut.mutate()}
          disabled={signOut.isPending}
          className="font-semibold text-green underline-offset-4 hover:underline"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}

function NotLiveNotice({ pharmacy }: { pharmacy: Pharmacy }) {
  return (
    <p className="mb-6 rounded-lg bg-amber-tint px-4 py-3 text-amber">
      <strong>{pharmacy.status === 'pending' ? 'Waiting for approval.' : 'Suspended.'}</strong> Shoppers can’t see{' '}
      {pharmacy.name} in search{pharmacy.status === 'pending' ? ' yet' : ''}.
    </p>
  );
}
