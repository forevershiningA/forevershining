import Link from 'next/link';
import { GuideStructuredData, guideMetadata } from '../_seo';

const seo = {
  slug: 'pricing',
  title: 'Memorial Pricing Guide | Forever Shining',
  description:
    "Transparent pricing for headstones, plaques, and memorials. Understand what's included and how customization affects cost.",
};

export const metadata = guideMetadata(seo);

export default function PricingGuide() {
  return (
    <div className="relative z-10 min-h-screen bg-white">
      <GuideStructuredData {...seo} />
      <div className="relative container mx-auto max-w-4xl px-8 py-12">
        <nav className="mb-8">
          <Link
            href="/designs"
            className="font-light text-slate-600 hover:text-slate-900"
          >
            ← Back to Designs
          </Link>
        </nav>

        <h1 className="mb-6 font-serif text-4xl font-light text-slate-900">
          Memorial Pricing Guide
        </h1>

        <div className="prose prose-slate max-w-none">
          <p className="mb-8 text-lg leading-relaxed font-light text-slate-700">
            We believe in transparent pricing. Understand exactly what you're
            paying for and what's included with your memorial purchase.
          </p>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            What's Included
          </h2>
          <ul className="list-disc space-y-2 pl-6 font-light text-slate-700">
            <li>Professional design consultation and unlimited revisions</li>
            <li>
              High-quality materials (granite, bronze, or stainless steel)
            </li>
            <li>Inscriptions in your choice of fonts at no additional cost</li>
            <li>First motif free (laser-etched products)</li>
            <li>
              Delivery options across the continental United States, confirmed
              with your quote
            </li>
            <li>10-year manufacturer warranty</li>
          </ul>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Factors Affecting Price
          </h2>
          <p className="mb-4 font-light text-slate-700">
            Memorial pricing varies based on several factors:
          </p>
          <ul className="list-disc space-y-2 pl-6 font-light text-slate-700">
            <li>
              <strong>Size:</strong> Larger memorials require more material and
              processing time
            </li>
            <li>
              <strong>Material:</strong> Laser-etched granite, bronze, and
              traditional engraving have different costs
            </li>
            <li>
              <strong>Customization:</strong> Additional motifs, photos, and
              complex designs may add to the cost
            </li>
            <li>
              <strong>Finish:</strong> Polished edges, borders, and special
              finishes affect pricing
            </li>
          </ul>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Get an Instant Quote
          </h2>
          <p className="mb-4 font-light text-slate-700">
            Use our online design tool to see real-time pricing as you customize
            your memorial. The price updates automatically as you add features,
            so there are no surprises.
          </p>

          <div className="mt-12 rounded-lg border border-green-200 bg-green-50 p-6">
            <h3 className="mb-3 font-serif text-xl font-light text-slate-900">
              Price Match Guarantee
            </h3>
            <p className="font-light text-slate-700">
              We offer competitive pricing and a price match guarantee. Contact
              us if you find a comparable memorial for less.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
