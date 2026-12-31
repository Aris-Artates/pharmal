import { Answers } from '@/features/landing/answers';
import { Footer } from '@/features/landing/footer';
import { ForPharmacies } from '@/features/landing/for-pharmacies';
import { GetTheApp } from '@/features/landing/get-the-app';
import { Hero } from '@/features/landing/hero';

export default function Landing() {
  return (
    <>
      <main>
        <Hero />
        <Answers />
        <ForPharmacies />
        <GetTheApp />
      </main>
      <Footer />
    </>
  );
}
