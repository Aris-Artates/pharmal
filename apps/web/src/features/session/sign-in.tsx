'use client';

import { explainError } from '@pharmal/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { isDemo } from '@/lib/site';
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

  return (
    <div className="flex min-h-dvh flex-col">
      <DemoStrip />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
        <Link href="/" className="self-start" aria-label="PharmaL, back to the front page">
          <Logo />
        </Link>
        <h1 className="mt-6 text-3xl font-bold tracking-tight">Sign in to your pharmacy</h1>

        {!options.data && <LoadState query={options} label="Loading sign-in" />}
        {options.data && options.data.sampleAccounts.length > 0 && (
          <>
            <p className="mt-2 text-soft">Choose a sample owner to see the portal as they would.</p>
            <ul className="mt-6 divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
              {options.data.sampleAccounts.map((account) => (
                <li key={account.email}>
                  <button
                    type="button"
                    disabled={signIn.isPending}
                    onClick={() => signIn.mutate(account.email)}
                    className="flex w-full items-baseline justify-between gap-4 px-4 py-3.5 text-left -outline-offset-3 hover:bg-green-tint disabled:opacity-60"
                  >
                    <span className="font-semibold">{account.pharmacy}</span>
                    <span className="text-soft">{account.name}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-soft">
              {isDemo
                ? 'This is a demo, so there is no password. The pharmacies and owners are made up.'
                : 'These accounts need no password and work only while the database runs on this computer.'}
            </p>
          </>
        )}
        {options.data?.sampleAccounts.length === 0 && (
          <p className="mt-2 text-soft">Sign-in is not set up on this site yet.</p>
        )}
        {signIn.isError && (
          <p role="alert" className="mt-4 text-red">
            Could not sign you in. {explainError(signIn.error).title}
          </p>
        )}
      </main>
    </div>
  );
}
