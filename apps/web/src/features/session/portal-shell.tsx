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
    <div className="min-h-dvh xl:grid xl:grid-cols-[var(--menu)_minmax(0,1fr)] xl:grid-rows-[auto_1fr]">
      <DemoStrip />
      <Navigation me={me.data} pharmacy={pharmacy} />
      <main className="min-w-0 xl:col-start-2">
        {pharmacy ? (
          <PharmacyContext value={pharmacy}>
            {pharmacy.status !== 'verified' && <NotLiveNotice pharmacy={pharmacy} />}
            <ToastProvider>{children}</ToastProvider>
          </PharmacyContext>
        ) : (
          <p className="px-(--edge) py-8 text-lg">
            Your login is not linked to a pharmacy yet. Ask the owner to invite you.
          </p>
        )}
      </main>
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
    <header className="flex flex-wrap items-center justify-between bg-green-dark text-white xl:sticky xl:top-0 xl:col-start-1 xl:row-span-2 xl:row-start-1 xl:h-dvh xl:flex-col xl:flex-nowrap xl:items-stretch">
      <div className="px-(--edge) pt-4 pb-3.5 xl:pt-6 xl:pb-9">
        <Logo onDark className="max-xl:text-base xl:text-xl" />
        <p className="mt-1.5 font-display text-2xl leading-[0.88] xl:mt-10 xl:text-[2.4rem]">{pharmacy?.name}</p>
      </div>
      <nav className="order-last grid w-full grid-cols-2 xl:order-none xl:grid-cols-1">
        {PAGES.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={path.startsWith(href) ? 'page' : undefined}
            className="flex h-14 items-center px-(--edge) text-lg font-bold -outline-offset-6 outline-white hover:bg-green aria-[current=page]:bg-mango aria-[current=page]:text-ink aria-[current=page]:outline-ink"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div aria-hidden className="banig grow [--mat:calc(var(--menu)*7/12)] max-xl:hidden" />
      <div className="px-(--edge) xl:py-5">
        <p className="max-xl:hidden">{me.name}</p>
        <button
          type="button"
          onClick={() => signOut.mutate()}
          disabled={signOut.isPending}
          className="py-2 font-semibold underline underline-offset-4 outline-white hover:no-underline"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}

function NotLiveNotice({ pharmacy }: { pharmacy: Pharmacy }) {
  return (
    <p className="bg-amber px-(--edge) py-4 text-lg text-white">
      <strong>{pharmacy.status === 'pending' ? 'Waiting for approval.' : 'Suspended.'}</strong> Shoppers can’t see{' '}
      {pharmacy.name} in search{pharmacy.status === 'pending' ? ' yet' : ''}.
    </p>
  );
}
