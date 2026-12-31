import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/ui/icon';
import { block } from './actions';
import portal from './pictures/portal.webp';

export function ForPharmacies() {
  return (
    <section id="pharmacies" className="bg-mango">
      <h2
        lang="fil"
        className="-ml-[0.03em] px-(--edge) pt-[calc(var(--edge)*1.2)] font-display text-(length:--shout) leading-[0.84] lg:whitespace-nowrap"
      >
        May botika <br className="lg:hidden" />
        ka ba?
      </h2>
      <div className="mt-6 grid lg:mt-10 lg:grid-cols-[7fr_5fr]">
        <div className="flex flex-col lg:order-last">
          <p className="px-(--edge) pb-5 text-(length:--lead) font-semibold">Do you run a pharmacy?</p>
          <ul className="grid grow px-(--edge) text-(length:--lead) leading-snug text-pretty *:flex *:items-center *:border-t-2 *:py-5 lg:auto-rows-fr">
            <li>Type a price, press Enter, and you are on the next one.</li>
            <li>A price that looks like a slip gets a question back. Every change can be undone.</li>
            <li>Put each branch on the map at its front door. Shoppers find it once you go live.</li>
            <li>Try it as Corazon Makatigbas, or another sample owner. No password.</li>
          </ul>
          <Link href="/portal/sign-in" className={`${block} bg-ink text-white outline-white hover:bg-green-dark`}>
            Try the pharmacy portal
            <Icon name="arrow" />
          </Link>
        </div>
        {/* On a phone, its lower left corner, which has the prices and the question. */}
        <div className="max-sm:flex max-sm:h-[108vw] max-sm:items-end max-sm:overflow-hidden">
          <Image
            src={portal}
            alt="The portal of Makatigbas Pharmacy. It asks whether paracetamol really went from ₱14.25 to ₱1,425.00."
            className="max-w-none max-sm:w-[152%] sm:size-full sm:object-cover sm:object-left-bottom"
          />
        </div>
      </div>
    </section>
  );
}
