import Link from 'next/link';
import { repositoryUrl } from '@/lib/site';
import { Logo } from '@/ui/logo';
import { AndroidDownload, BrowserVersion } from './actions';
import { Film } from './film';

export function Hero() {
  return (
    <div className="hero bg-green text-white">
      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between gap-6 px-(--edge) py-6 lg:py-[calc(var(--edge)*0.6)]">
          <Logo onDark className="text-[max(1.25rem,1.4vw)]" />
          <nav
            aria-label="Main"
            className="flex gap-[1.5em] text-[max(1rem,calc(var(--copy)*0.9))] font-semibold *:underline-offset-6 *:hover:underline"
          >
            <a href="#pharmacies" className="max-sm:hidden">
              For pharmacies
            </a>
            <a href={repositoryUrl}>Source code</a>
          </nav>
        </header>

        <h1
          lang="fil"
          className="mt-auto px-(--edge) font-display text-(length:--headline) leading-[0.84] whitespace-nowrap max-lg:pt-6"
        >
          Ang gamot <br />
          na hanap mo, <br />
          baka nasa <br />
          kanto lang.
        </h1>

        <div className="grid gap-x-(--edge) gap-y-3 px-(--edge) pt-7 pb-8 text-(length:--copy) sm:grid-cols-[6fr_5fr]">
          <p className="text-pretty">
            The medicine you need may be just around the corner. PharmaL shows which pharmacies near you have it, and
            what each one charges.
          </p>
          <p>
            Free, with no account to make.{' '}
            <Link href="#get" className="whitespace-nowrap underline underline-offset-4 hover:no-underline">
              How to install it
            </Link>
          </p>
        </div>

        <div className="grid sm:grid-cols-[6fr_5fr]">
          <AndroidDownload />
          <BrowserVersion />
        </div>
      </div>

      <div className="banig flex items-end justify-center lg:justify-end">
        <Film />
      </div>
    </div>
  );
}
