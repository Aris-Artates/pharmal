import Link from 'next/link';
import { repositoryUrl, webAppUrl } from '@/lib/site';
import { Logo } from '@/ui/logo';
import { Weave } from './weave';

export function Footer() {
  return (
    <footer className="bg-green-dark text-white">
      <div className="relative h-14 overflow-hidden">
        <Weave className="absolute inset-0 size-full" />
      </div>
      <div className="mx-auto grid max-w-[84rem] gap-x-16 gap-y-10 px-5 py-14 sm:px-8 lg:grid-cols-[1fr_auto]">
        <div className="max-w-[62ch] space-y-4">
          <Logo onDark />
          <p>
            This is a portfolio project. The pharmacies, their owners and every price are made up, so don’t count on
            them when you need medicine.
          </p>
          <p>
            The medicines are real, apart from the ones at Duterteh Drugstore. Its Cocainol, Shabuprofen and Weedamin C
            are a joke about ordinary paracetamol, ibuprofen and vitamin C.
          </p>
          <p>
            Made by <Maker name="Aris-Artates" /> and <Maker name="f1shest" /> with TypeScript, React Native, Next.js,
            NestJS and PostgreSQL. Maps by OpenFreeMap, with data from OpenStreetMap.
          </p>
        </div>
        <ul className="grid content-start gap-3 font-semibold *:underline-offset-4 *:hover:underline">
          <li>
            <a href={webAppUrl}>Browser version</a>
          </li>
          <li>
            <Link href="/portal/sign-in">Pharmacy portal</Link>
          </li>
          <li>
            <a href={repositoryUrl}>Source code</a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

/** One of the people behind PharmaL, by their name on GitHub. */
function Maker({ name }: { name: string }) {
  return (
    <a href={`https://github.com/${name}`} className="font-semibold underline underline-offset-4 hover:no-underline">
      {name}
    </a>
  );
}
