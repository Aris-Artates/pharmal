import { formatMoney } from '@pharmal/contracts';
import { createDemoClient } from '@pharmal/demo';
import Image from 'next/image';
import map from './pictures/map.webp';
import search from './pictures/search.webp';
import { Question } from './question';

export function Answers() {
  return (
    <section aria-label="What PharmaL tells you" className="grid lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr]">
      <div className="bg-ground p-(--edge)">
        <Question meaning="Do they have it?">Meron ba?</Question>
        <p className="mt-3 max-w-[34ch] text-(length:--copy) text-pretty">
          Search for the brand or the generic name. Biogesic also finds plain paracetamol.
        </p>
        <Image
          src={search}
          alt="A search for Biogesic finds paracetamol, as a 500 mg tablet."
          className="mt-8 w-full max-lg:max-w-[36rem]"
        />
      </div>

      <div className="bg-ink p-(--edge) text-white">
        <Question meaning="How much is it?">Magkano?</Question>
        <SameCounter />
      </div>

      <div className="relative overflow-hidden bg-[#aecfe2] lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {/* On Manila Bay, where the map has nothing to say. */}
        <div className="p-(--edge) lg:absolute lg:top-[40%] lg:left-0 lg:z-1 lg:max-w-[46%] lg:py-0 lg:pr-0">
          <Question meaning="Where is it?">
            Saan <br className="max-lg:hidden" />
            banda?
          </Question>
          <p className="mt-3 text-(length:--copy) text-pretty">
            Filter by distance, price or type, and get directions.
          </p>
        </div>
        {/* On a phone, only the part with the pharmacies, so that their prices can be read. */}
        <div className="overflow-hidden max-lg:h-[118vw] lg:size-full">
          <Image
            src={map}
            alt="A map of Manila with the price of paracetamol at each of seven pharmacies."
            className="max-w-none max-lg:-mt-[26%] max-lg:-ml-[72%] max-lg:w-[172%] lg:size-full lg:object-cover lg:object-[70%_0]"
          />
        </div>
        <p className="absolute right-0 bottom-0 bg-white/85 px-3 py-1 text-sm">
          © OpenMapTiles, data from{' '}
          <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2">
            OpenStreetMap
          </a>
        </p>
      </div>
    </section>
  );
}

/** One medicine under two names, with what the sample pharmacy asks for each. The capsules are as long as the prices. */
async function SameCounter() {
  const demo = createDemoClient();
  const { medicines } = await demo.catalogue();
  const { id: medicineId } = medicines.find(({ name, strength }) => name === 'Paracetamol' && strength === '500 mg')!;
  const manila = (await demo.cities()).find(({ name }) => name === 'Manila')!;
  const priceOf = async (kind: 'branded' | 'generic') => {
    const offers = await demo.searchOffers({ medicineId, kind, lat: manila.lat, lng: manila.lng });
    return offers.find(({ pharmacy, branch }) => pharmacy === 'Botika Dimagiba' && branch === 'Paco')!;
  };
  const [branded, generic] = await Promise.all([priceOf('branded'), priceOf('generic')]);
  const money = ({ price, currency }: typeof branded) => formatMoney(price, currency);

  return (
    <>
      <ul className="mt-8">
        <li className="flex h-(--capsule) overflow-hidden rounded-full text-ink">
          <span className="flex flex-1 items-center bg-mango pl-[7%] text-(length:--lead) font-bold">
            {branded.brandName}
          </span>
          <span className="flex flex-1 items-center bg-[#fff6df] pl-[4%] font-display text-[calc(var(--capsule)*0.56)]">
            {money(branded)}
          </span>
        </li>
        <li className="mt-4 flex items-center gap-5">
          <span
            aria-hidden
            className="h-(--capsule) shrink-0 rounded-full bg-linear-to-r from-mango from-50% to-[#fff6df] to-50%"
            style={{ width: `${(100 * generic.price) / branded.price}%` }}
          />
          <span className="text-(length:--lead) leading-none font-bold">
            Generic
            <span className="block font-display text-(length:--price) leading-[0.9] text-mango">{money(generic)}</span>
          </span>
        </li>
      </ul>
      <p className="mt-6 max-w-[46ch] text-(length:--copy) text-pretty">
        That is {branded.units} tablets of the same medicine, at the same counter in our sample data. You also see the
        price of one tablet, and when the pharmacy last checked it.
      </p>
    </>
  );
}
