import Image, { type StaticImageData } from 'next/image';
import have from './pictures/have.webp';
import howMuch from './pictures/how-much.webp';
import where from './pictures/where.webp';

interface Answer {
  /** What people ask at the counter, and the same in English. */
  question: string;
  meaning: string;
  answer: string;
  picture: StaticImageData;
  alt: string;
}

const ANSWERS: Answer[] = [
  {
    question: 'Meron ba?',
    meaning: 'Do they have it?',
    answer:
      'Search for the brand or the generic name. Biogesic also finds plain paracetamol, which often costs far less.',
    picture: have,
    alt: 'A search for Biogesic finds paracetamol, as a 500 mg tablet.',
  },
  {
    question: 'Magkano?',
    meaning: 'How much is it?',
    answer: 'See the price of the pack and of one tablet, and when the pharmacy last checked it.',
    picture: howMuch,
    alt: 'Two pharmacies with their prices, how far away they are, and which one is the cheapest.',
  },
  {
    question: 'Saan banda?',
    meaning: 'Where is it?',
    answer: 'Filter by distance, price, type or pharmacy. Then see who is left on a map, and get directions.',
    picture: where,
    alt: 'A map of Manila with the price at each pharmacy.',
  },
];

export function Answers() {
  return (
    <section aria-label="What PharmaL tells you" className="bg-white">
      <div className="mx-auto grid max-w-[84rem] gap-x-8 gap-y-14 px-5 py-16 sm:px-8 md:grid-cols-3 lg:py-24">
        {ANSWERS.map(({ question, meaning, answer, picture, alt }) => (
          <div key={question}>
            <Image src={picture} alt={alt} className="w-full rounded-xl border border-line" />
            <h2 lang="fil" className="mt-6 text-4xl font-extrabold tracking-tight">
              {question}
            </h2>
            <p className="mt-1 text-xl font-semibold text-green">{meaning}</p>
            <p className="mt-2 max-w-[34ch] text-lg text-pretty">{answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
