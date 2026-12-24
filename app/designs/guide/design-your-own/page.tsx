import Link from 'next/link';
import { GuideStructuredData, guideMetadata } from '#/lib/guide-seo';

const seo = {
  path: '/designs/guide/design-your-own',
  title: 'Design Your Own Memorial Guide | Forever Shining',
  description:
    'Learn how to use our online design tool to create a personalized memorial. Step-by-step guide to customizing headstones and plaques.',
};

export const metadata = guideMetadata(seo);

export default function DesignYourOwnGuide() {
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
          Design Your Own Memorial Guide
        </h1>

        <div className="prose prose-slate max-w-none">
          <p className="mb-8 text-lg leading-relaxed font-light text-slate-700">
            Our interactive design tool makes it easy to create a personalized
            memorial online. Follow this step-by-step guide to customize your
            headstone or plaque with inscriptions, motifs, and photos.
          </p>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Getting Started
          </h2>
          <p className="mb-4 font-light text-slate-700">
            Begin by choosing a design template that matches your preferences.
            You can select from various shapes, materials, and themes including
            mother memorials, religious designs, and more.
          </p>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Customization Features
          </h2>
          <ul className="list-disc space-y-2 pl-6 font-light text-slate-700">
            <li>Add and edit inscriptions with 10+ professional fonts</li>
            <li>
              Choose from over 5,000 motifs including religious symbols, flora,
              and fauna. Compare the artwork in these{' '}
              <Link
                className="underline"
                href="/designs/laser-etched-headstone/butterfly-memorial"
              >
                butterfly headstone designs
              </Link>
              .
            </li>
            <li>
              Upload and position photos with laser-etching or ceramic overlay
              options
            </li>
            <li>
              Adjust sizes, colors, and positioning with real-time preview
            </li>
            <li>Save designs and return to edit later</li>
          </ul>

          <h2 className="mt-12 mb-4 font-serif text-2xl font-light text-slate-900">
            Live Preview
          </h2>
          <p className="mb-4 font-light text-slate-700">
            As you customize your memorial, you'll see changes immediately in
            our interactive preview. This ensures your design looks exactly as
            you envision before ordering.
          </p>

          <div className="mt-12 rounded-lg border border-blue-200 bg-blue-50 p-6">
            <h3 className="mb-3 font-serif text-xl font-light text-slate-900">
              Need Help?
            </h3>
            <p className="font-light text-slate-700">
              Our design team is here to assist you. Contact us for personalized
              guidance on creating the perfect memorial.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
