import Link from 'next/link';
import { repositoryUrl, webAppUrl } from '@/lib/site';
import { Logo } from '@/ui/logo';

export function Footer() {
  return (
    <footer className="bg-green-dark text-white">
      <div className="banig h-(--mat)" />
      <div className="grid gap-x-(--edge) gap-y-10 p-(--edge) text-[max(1rem,calc(var(--copy)*0.88))] md:grid-cols-2 lg:grid-cols-[4fr_4fr_4fr_auto]">
        <div className="space-y-4">
          <Logo onDark className="text-[max(1.25rem,1.4vw)]" />
          <p className="text-pretty">
            Made by <Maker name="Aris-Artates" /> and <Maker name="f1shest" /> with TypeScript, React Native, Next.js,
            NestJS and PostgreSQL. Maps by OpenFreeMap, with data from OpenStreetMap.
          </p>
        </div>
        <p className="text-pretty">
          This is a portfolio project. The pharmacies, their owners and every price are made up, so don’t count on them
          when you need medicine.
        </p>
        <p className="text-pretty">
          The medicines are real, apart from the ones at Duterteh Drugstore. Its Cocainol, Shabuprofen and Weedamin C
          are a joke about ordinary paracetamol, ibuprofen and vitamin C.
        </p>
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
