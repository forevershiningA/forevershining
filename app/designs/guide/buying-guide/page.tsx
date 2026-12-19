import Link from 'next/link';
import { GuideStructuredData, guideMetadata } from '../_seo';

const seo = {
  slug: 'buying-guide',
  title: 'Memorial Buying Guide | Forever Shining',
  description:
    'Complete guide to ordering your memorial online. From design to delivery, understand the entire process.',
};

export const metadata = guideMetadata(seo);

export default function BuyingGuide() {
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
          Memorial Buying Guide
        </h1>

        <div className="prose prose-slate max-w-none">
          <p className="mb-8 text-lg leading-relaxed font-light text-slate-700">
            Ordering a memorial online is straightforward with our step-by-step
            process. Here's everything you need to know from design to
            installation.
          </p>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Step 1: Design Your Memorial
          </h2>
          <p className="mb-4 font-light text-slate-700">
            Browse our design templates or start from scratch. Use our
            interactive tool to:
          </p>
          <ul className="list-disc space-y-2 pl-6 font-light text-slate-700">
            <li>Select your preferred shape and material</li>
            <li>Add personalized inscriptions and verses</li>
            <li>Choose from thousands of motifs</li>
            <li>Upload photos for laser-etching or ceramic overlay</li>
            <li>See real-time pricing as you customize</li>
          </ul>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Step 2: Review and Approve Proofs
          </h2>
          <p className="mb-4 font-light text-slate-700">
            After you place your order, we create detailed digital proofs for
            your approval. You can request unlimited revisions until you're
            completely satisfied with the design.
          </p>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Step 3: Manufacturing
          </h2>
          <p className="mb-4 font-light text-slate-700">
            Once you approve the final design, we begin manufacturing your
            memorial. Production times:
          </p>
          <ul className="list-disc space-y-2 pl-6 font-light text-slate-700">
            <li>Laser-etched granite: 2-3 weeks (express 1-week available)</li>
            <li>Bronze plaques: 6-8 weeks</li>
            <li>Traditional engraved: 8-15 weeks</li>
          </ul>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Step 4: Delivery and Installation
          </h2>
          <p className="mb-4 font-light text-slate-700">
            Delivery options depend on the memorial type and destination. For
            heavy headstones, freight may be arranged to a commercial address or
            local depot. We confirm shipping and available installation support
            for your US location before production begins.
          </p>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-6">
              <h3 className="mb-3 font-serif text-xl font-light text-slate-900">
                10-Year Warranty
              </h3>
              <p className="text-sm font-light text-slate-700">
                All memorials include a comprehensive 10-year manufacturer
                warranty covering defects in materials and workmanship.
              </p>
            </div>

            <div className="rounded-lg border border-green-200 bg-green-50 p-6">
              <h3 className="mb-3 font-serif text-xl font-light text-slate-900">
                Secure Payment
              </h3>
              <p className="text-sm font-light text-slate-700">
                We accept all major credit cards and offer secure payment
                processing. Payment plans available for larger orders.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
