import React from 'react';
import Link from 'next/link';
import SimilarDesigns from './SimilarDesigns';
import type { SavedDesignMetadata } from '#/lib/saved-designs-data';
import {
  BuildingOffice2Icon,
  ClipboardDocumentCheckIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
  PhotoIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SwatchIcon,
} from '@heroicons/react/24/outline';

/**
 * Format shape name for display - convert snake_case or lowercase to Title Case
 */
function formatShapeName(shapeName: string): string {
  return shapeName
    .replace(/_/g, ' ')
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function ResourceIcon({
  icon: Icon,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}) {
  return (
    <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-[#d8c487]/60 bg-[#fbfaf5] text-[#9b7a24] transition-colors group-hover:border-[#b8942e] group-hover:bg-[#f6f0dc]">
      <Icon className="h-5 w-5 stroke-[1.6]" aria-hidden="true" />
    </div>
  );
}

function SectionIcon({
  icon: Icon,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}) {
  return (
    <span className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-[#d8c487]/60 bg-[#fbfaf5] text-[#9b7a24]">
      <Icon className="h-4 w-4 stroke-[1.6]" aria-hidden="true" />
    </span>
  );
}

export default function DesignContentSections({
  intro,
  designNotes,
  specs,
  compliance,
  care,
  faq,
  relatedDesigns,
  sameCategoryDesigns,
  categoryTitle,
  categoryHref,
  showCatalogTagline,
}: {
  intro: string;
  designNotes: {
    inscriptionGuidance: React.ReactNode;
    fontGuidance: string;
    motifGuidance: string;
    photoGuidance: string;
  };
  specs: Record<string, string>;
  compliance: { title: string; content: string };
  care?: { title: string; content: string };
  faq: { question: string; answer: string }[];
  relatedDesigns: SavedDesignMetadata[];
  sameCategoryDesigns: SavedDesignMetadata[];
  categoryTitle: string;
  categoryHref?: string;
  showCatalogTagline?: boolean;
}) {
  return (
    <div className="mt-12 border-t border-slate-200 bg-white text-slate-900">
      <div className="container mx-auto max-w-7xl px-8 py-12">
        {/* Intro Section */}
        <div className="mb-12">
          <p className="text-lg leading-relaxed font-light text-slate-700">
            {intro}
          </p>
        </div>

        {/* Design Notes Section */}
        <div className="mb-12">
          <h2 className="mb-6 font-serif text-2xl font-light text-slate-900">
            Why This Layout Works
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-blue-200/50 bg-blue-50/50 p-6">
              <h3 className="mb-3 flex items-center gap-3 font-medium text-slate-900">
                <SectionIcon icon={DocumentTextIcon} />
                <span>Names, Dates & Verse Fit</span>
              </h3>
              <p className="mb-2 text-sm font-light text-slate-700">
                {designNotes.inscriptionGuidance}
              </p>
              <p className="text-sm font-light text-slate-600">
                {designNotes.fontGuidance}
              </p>
            </div>

            <div className="rounded-lg border border-purple-200/50 bg-purple-50/50 p-6">
              <h3 className="mb-3 flex items-center gap-3 font-medium text-slate-900">
                <SectionIcon icon={SwatchIcon} />
                <span>Motif Placement</span>
              </h3>
              <p className="text-sm font-light text-slate-700">
                {designNotes.motifGuidance}
              </p>
            </div>

            {designNotes.photoGuidance && (
              <div className="rounded-lg border border-green-200/50 bg-green-50/50 p-6 md:col-span-2">
                <h3 className="mb-3 flex items-center gap-3 font-medium text-slate-900">
                  <SectionIcon icon={PhotoIcon} />
                  <span>Photo Guidelines</span>
                </h3>
                <p className="text-sm font-light text-slate-700">
                  {designNotes.photoGuidance}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Specifications Table */}
        <div className="mb-12">
          <h2 className="mb-6 font-serif text-2xl font-light text-slate-900">
            Sizes, Materials & Options
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse overflow-hidden rounded-lg bg-white shadow-sm">
              <tbody>
                {Object.entries(specs).map(([key, value], index) => (
                  <tr
                    key={key}
                    className={index % 2 === 0 ? 'bg-slate-50' : 'bg-white'}
                  >
                    <th
                      scope="row"
                      className="w-1/3 border-b border-slate-200 px-6 py-4 text-left font-medium text-slate-900"
                    >
                      {key}
                    </th>
                    <td className="border-b border-slate-200 px-6 py-4 font-light text-slate-700">
                      {value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Compliance Note */}
        <div className="mb-12">
          <div className="rounded-lg border border-amber-200/50 bg-amber-50/50 p-8">
            <h2 className="mb-4 flex items-center gap-3 font-serif text-2xl font-light text-slate-900">
              <SectionIcon icon={ShieldCheckIcon} />
              <span>{compliance.title}</span>
            </h2>
            <p className="leading-relaxed font-light text-slate-700">
              {compliance.content}
            </p>
          </div>
        </div>

        {/* Care & Longevity */}
        {care && (
          <div className="mb-12">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-8">
              <h2 className="mb-4 flex items-center gap-3 font-serif text-2xl font-light text-slate-900">
                <SectionIcon icon={SparklesIcon} />
                <span>{care.title}</span>
              </h2>
              <p className="leading-relaxed font-light text-slate-700">
                {care.content}
              </p>
            </div>
          </div>
        )}

        {/* FAQ Section */}
        <div className="mb-12">
          <h2 className="mb-6 font-serif text-2xl font-light text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {faq.map((item, index) => (
              <details
                key={index}
                className="group overflow-hidden rounded-lg border border-slate-200 bg-white"
              >
                <summary className="flex cursor-pointer items-center justify-between px-6 py-4 font-medium text-slate-900 transition-colors hover:bg-slate-50">
                  <span className="font-light">{item.question}</span>
                  <svg
                    className="h-5 w-5 text-slate-400 transition-transform group-open:rotate-180"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </summary>
                <div className="px-6 pt-2 pb-4">
                  <p className="leading-relaxed font-light text-slate-700">
                    {item.answer}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>

        <SimilarDesigns designs={relatedDesigns} />

        {/* Category Exploration */}
        {sameCategoryDesigns.length > 0 && (
          <div className="mb-12">
            <h2 className="mb-4 font-serif text-2xl font-light text-slate-900">
              More {categoryTitle} Designs
            </h2>
            <p className="mb-6 font-light text-slate-600">
              Explore our collection of {categoryTitle.toLowerCase()} designs in
              various styles and materials.
            </p>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {sameCategoryDesigns.map((catDesign) => (
                <Link
                  key={catDesign.id}
                  href={`/designs/${catDesign.productSlug}/${catDesign.category}/${catDesign.slug}`}
                  className="group block overflow-hidden rounded-lg border border-slate-200 bg-white transition-all hover:shadow-lg"
                >
                  <div className="aspect-square overflow-hidden bg-slate-100">
                    <img
                      src={`/screenshots/v2026-3d/${catDesign.id}_small.png`}
                      alt={`${catDesign.shapeName ? `${formatShapeName(catDesign.shapeName)} ` : ''}${catDesign.title} memorial design`}
                      className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-2 text-xs font-light text-slate-600 transition-colors group-hover:text-slate-900">
                      {catDesign.shapeName
                        ? `${formatShapeName(catDesign.shapeName)} - ${catDesign.title}`
                        : catDesign.title}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
            <div className="mt-6 text-center">
              <Link
                href={categoryHref ?? '/designs'}
                className="inline-flex items-center gap-2 font-light text-slate-600 transition-colors hover:text-slate-900"
              >
                View all {categoryTitle} designs
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </Link>
            </div>
          </div>
        )}

        {/* Helpful Resources */}
        <div className="mb-12">
          <h2 className="mb-6 font-serif text-2xl font-light text-slate-900">
            Helpful Resources
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Link
              href="/designs/guide/design-your-own"
              className="group flex items-start gap-4 rounded-lg border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-md"
            >
              <ResourceIcon icon={PencilSquareIcon} />
              <div className="flex-1">
                <h3 className="font-medium text-slate-900 transition-colors group-hover:text-[#8a6b1f]">
                  Design Guide
                </h3>
                <p className="mt-1 text-sm font-light text-slate-600">
                  Learn how to customize your memorial design online
                </p>
              </div>
            </Link>

            <Link
              href="/designs/guide/pricing"
              className="group flex items-start gap-4 rounded-lg border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-md"
            >
              <ResourceIcon icon={CurrencyDollarIcon} />
              <div className="flex-1">
                <h3 className="font-medium text-slate-900 transition-colors group-hover:text-[#8a6b1f]">
                  Pricing Guide
                </h3>
                <p className="mt-1 text-sm font-light text-slate-600">
                  Understand memorial pricing and what's included
                </p>
              </div>
            </Link>

            <Link
              href="/memorials/cemetery-requirements"
              className="group flex items-start gap-4 rounded-lg border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-md"
            >
              <ResourceIcon icon={BuildingOffice2Icon} />
              <div className="flex-1">
                <h3 className="font-medium text-slate-900 transition-colors group-hover:text-[#8a6b1f]">
                  Cemetery Regulations
                </h3>
                <p className="mt-1 text-sm font-light text-slate-600">
                  Important information about cemetery compliance
                </p>
              </div>
            </Link>

            <Link
              href="/designs/guide/buying-guide"
              className="group flex items-start gap-4 rounded-lg border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-md"
            >
              <ResourceIcon icon={ClipboardDocumentCheckIcon} />
              <div className="flex-1">
                <h3 className="font-medium text-slate-900 transition-colors group-hover:text-[#8a6b1f]">
                  Buying Guide
                </h3>
                <p className="mt-1 text-sm font-light text-slate-600">
                  Step-by-step guide to ordering your memorial
                </p>
              </div>
            </Link>
          </div>
        </div>

        {showCatalogTagline && (
          <div className="py-8 text-center">
            <p className="text-sm font-light text-slate-600">
              Request a proof and confirm delivery and warranty terms
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
