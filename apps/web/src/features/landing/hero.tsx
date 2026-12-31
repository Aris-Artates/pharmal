import Link from 'next/link';
import { repositoryUrl } from '@/lib/site';
import { Logo } from '@/ui/logo';
import { AndroidDownload, BrowserVersion } from './actions';
import { Film } from './film';
import { Weave } from './weave';

export function Hero() {
  return (
    <div className="bg-green text-white lg:grid lg:min-h-[min(100dvh,56rem)] lg:grid-cols-[1.15fr_1fr]">
      <div className="flex flex-col px-5 pt-5 pb-12 sm:px-8 lg:pr-12 lg:pb-10 lg:pl-[max(2rem,calc(50vw-40rem))]">
        <header className="flex items-center justify-between gap-6">
          <Logo onDark />
          <nav aria-label="Main" className="flex gap-6 font-semibold *:underline-offset-6 *:hover:underline">
            <a href="#pharmacies" className="max-sm:hidden">
              For pharmacies
            </a>
            <a href={repositoryUrl}>Source code</a>
          </nav>
        </header>

        <div className="my-auto pt-14 lg:pt-10">
          <h1
            lang="fil"
            className="max-w-[11em] text-[clamp(2.75rem,5.6vw,4.75rem)] leading-[1.02] font-extrabold tracking-tight text-balance"
          >
            Ang gamot na hanap mo, baka nasa kanto lang.
          </h1>
          <p className="mt-5 max-w-[32rem] text-xl text-pretty">
            The medicine you need may be just around the corner. PharmaL shows which pharmacies near you have it, and
            what each one charges.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <AndroidDownload />
            <BrowserVersion />
          </div>
          <p className="mt-4 text-white/85">
            Free, with no account to make.{' '}
            <Link href="#get" className="underline underline-offset-4 hover:no-underline">
              How to install it
            </Link>
          </p>
        </div>
      </div>

      <div className="relative grid place-items-center overflow-hidden px-5 py-10 sm:px-8">
        <Weave className="absolute inset-0 size-full" />
        <Film />
      </div>
    </div>
  );
}
