import MemorialGuide from '../_guide';
import { guideMetadata } from '#/lib/guide-seo';

const seo = {
  path: '/memorials/pricing',
  title: 'Memorial Pricing Guide',
  description:
    'See how size, material, and engraving affect your estimate and what to check in a written quote before you order.',
};
export const metadata = guideMetadata(seo);
export default function PricingGuide() {
  return (
    <MemorialGuide
      seo={seo}
      image="/visuals/home-styles/5.webp"
      alt="Bronze memorial plaque with a decorative border and raised lettering"
      sections={[
        {
          title: 'Compare starting prices',
          text: 'Catalog estimates are based on sample sizes and finishes. When comparing two designs, check the dimensions, material, and whether the price includes a base or stand.',
        },
        {
          title: 'Choose a size and finish',
          text: 'A larger stone generally requires more material. Compare the cost of laser etching on black granite, traditional engraving, and cast bronze. Polished edges and decorative borders can also change the price.',
        },
        {
          title: 'Estimate personalization',
          text: 'Use the 3D designer to see how the estimate changes as you add lettering, portraits, motifs, or accessories. Save your preferred design so you can refer to it when requesting a quote.',
        },
        {
          title: 'Request an itemized quote',
          text: 'Send your design, dimensions, and delivery location. Ask which charges cover the memorial, base, inscription, artwork, taxes, freight, foundation, permits, and installation. Only services listed in your quote are included.',
        },
        {
          title: 'Review the total',
          text: 'Check the currency and final amount against the design you approved. Ask for written warranty terms, including exclusions and who pays for transport or reinstallation if you make a claim.',
        },
      ]}
    />
  );
}
