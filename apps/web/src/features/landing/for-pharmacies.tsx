import Image from 'next/image';
import Link from 'next/link';
import portal from './pictures/portal.webp';

export function ForPharmacies() {
  return (
    <section id="pharmacies" className="overflow-hidden bg-mango">
      <div className="grid items-center gap-x-14 gap-y-10 px-5 py-16 sm:px-8 lg:grid-cols-[25rem_minmax(0,1fr)] lg:py-24 lg:pr-0 lg:pl-[max(2rem,calc(50vw-40rem))]">
        <div>
          <h2 lang="fil" className="text-5xl leading-[1.05] font-extrabold tracking-tight text-balance">
            May botika ka ba?
          </h2>
          <p className="mt-2 text-xl font-semibold">Do you run a pharmacy?</p>
          <ul className="mt-6 grid gap-4 text-lg text-pretty">
            <li>Type a price, press Enter, and you are on the next one. Every change can be undone.</li>
            <li>A price that looks like a slip, such as ₱9,850 for ₱98.50, gets a question back.</li>
            <li>Put each branch on the map at its front door. Shoppers find it once you go live.</li>
          </ul>
          <Link
            href="/portal/sign-in"
            className="mt-8 inline-flex min-h-13 items-center rounded-lg bg-ink px-5 text-lg font-semibold text-white hover:bg-green-dark"
          >
            Try the pharmacy portal
          </Link>
          <p className="mt-3">Sign in as Corazon Makatigbas, or another sample owner. No password.</p>
        </div>
        <Image
          src={portal}
          alt="The portal of Makatigbas Pharmacy, with the price, stock and age of each item at its Ermita branch."
          className="w-full rounded-xl shadow-[0_0_0_1px_rgb(18_33_28/0.12),-14px_14px_0_#e0a71c] max-lg:max-w-3xl lg:w-[72rem] lg:max-w-none"
        />
      </div>
    </section>
  );
}
