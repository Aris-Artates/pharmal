import '@fontsource/passion-one/latin-700.css';
import { Answers } from '@/features/landing/answers';
import { Footer } from '@/features/landing/footer';
import { ForPharmacies } from '@/features/landing/for-pharmacies';
import { GetTheApp } from '@/features/landing/get-the-app';
import { Hero } from '@/features/landing/hero';
import '@/features/landing/landing.css';

export default function Landing() {
  return (
    <div className="landing">
      <main>
        <Hero />
        <Answers />
        <ForPharmacies />
        <GetTheApp />
      </main>
      <Footer />
    </div>
  );
}
