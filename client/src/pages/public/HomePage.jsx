// Public homepage. Categories come from the real API; providers and shops are
// preview data (marked with a badge) until their increments are built.
import { Hero } from './home/Hero.jsx';
import { CategoriesSection } from './home/CategoriesSection.jsx';
import { HowItWorks } from './home/HowItWorks.jsx';
import { FeaturedProviders } from './home/FeaturedProviders.jsx';
import { JoinSection } from './home/JoinSection.jsx';
import { ShopsSection } from './home/ShopsSection.jsx';
import { CtaSection } from './home/CtaSection.jsx';

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoriesSection />
      <HowItWorks />
      <FeaturedProviders />
      <JoinSection />
      <ShopsSection />
      <CtaSection />
    </>
  );
}
