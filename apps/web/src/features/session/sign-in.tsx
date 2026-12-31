'use client';

import { explainError } from '@pharmal/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { isDemo } from '@/lib/site';
import { Icon } from '@/ui/icon';
import { Logo } from '@/ui/logo';
import { LoadState } from '@/ui/load-state';
import { DemoStrip } from './demo-strip';

export function SignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const options = useQuery({ queryKey: ['sign-in-options'], queryFn: api.signInOptions });
  const signIn = useMutation({
    mutationFn: api.signInAsSample,
    onSuccess: () => {
      queryClient.clear();
      router.replace('/portal/inventory');
    },
  });

  const accounts = options.data?.sampleAccounts ?? [];
  return (
    <div className="flex min-h-dvh flex-col">
      <DemoStrip />
      <main className="grid flex-1 max-lg:grid-rows-[auto_1fr] lg:grid-cols-[5fr_auto_6fr]">
        <div className="flex flex-col bg-mango">
          <Link href="/" className="m-(--edge) self-start outline-ink" aria-label="PharmaL, back to the front page">
            <Logo />
          </Link>
          <h1 className="mt-auto px-(--edge) pt-8">
            <span
              lang="fil"
              className="block font-display text-[clamp(3.75rem,7.6vw,9rem)] leading-[0.84] *:whitespace-nowrap"
            >
              <span>Alin ang</span> <br />
              <span>botika mo?</span>
            </span>
            <span className="mt-4 block text-2xl font-bold">Sign in to your pharmacy</span>
          </h1>
          <p className="max-w-[44ch] px-(--edge) pt-2 pb-8 text-lg text-pretty">
            {accounts.length > 0 &&
              (isDemo
                ? 'Choose an owner to see the portal as they would. This is a demo, so there is no password.'
                : 'These accounts need no password and work only while the database runs on this computer.')}
          </p>
        </div>

        <div aria-hidden className="banig w-(--mat) [--mat:max(3.75rem,5vw)] max-lg:hidden" />

        <div className="flex flex-col bg-white">
          {!options.data && <LoadState query={options} label="Loading sign-in" />}
          {options.data && accounts.length === 0 && (
            <p className="px-(--edge) py-8 text-lg">Sign-in is not set up on this site yet.</p>
          )}
          <ul className="grid flex-1 auto-rows-fr divide-y-2 divide-ink">
            {accounts.map((account) => (
              <li key={account.email} className="grid">
                <button
                  type="button"
                  disabled={signIn.isPending}
                  onClick={() => signIn.mutate(account.email)}
                  className="flex min-h-20 items-center gap-4 px-(--edge) py-3 text-left -outline-offset-6 outline-ink hover:bg-mango disabled:opacity-60"
                >
                  <span className="grow">
                    <span className="block font-display text-[clamp(1.9rem,3vw,3.25rem)] leading-[0.9]">
                      {account.pharmacy}
                    </span>
                    <span className="mt-1 block text-lg">{account.name}</span>
                  </span>
                  <Icon name="arrow" className="size-7" />
                </button>
              </li>
            ))}
          </ul>
          {signIn.isError && (
            <p role="alert" className="bg-red px-(--edge) py-4 text-lg text-white">
              Could not sign you in. {explainError(signIn.error).title}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
