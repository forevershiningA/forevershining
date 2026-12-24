'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { SavedDesignMetadata } from '#/lib/saved-designs-data';
import { isDesignIndexable } from '#/lib/design-publication';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import MobileNavToggle from '#/components/shared/MobileNavToggle';
import DesignsTreeNav from '#/components/designs/DesignsTreeNav';

interface ProductPageClientProps {
  productSlug: string;
}

export default function ProductPageClient({
  productSlug,
}: ProductPageClientProps) {
  const [designs, setDesigns] = useState<SavedDesignMetadata[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get all designs and filter by product slug
    import('#/lib/saved-designs-data').then(({ getAllSavedDesigns }) => {
      const allDesigns = getAllSavedDesigns();
      const filtered = allDesigns.filter(
        (d) => d.productSlug === productSlug && isDesignIndexable(d),
      );
      setDesigns(filtered);
      setLoading(false);
    });
  }, [productSlug]);

  if (loading) {
    return (
      <>
        <MobileNavToggle>
          <DesignsTreeNav />
        </MobileNavToggle>
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100 md:ml-[400px]">
          <div className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-slate-800" />
            <p className="font-light text-slate-600">Loading designs...</p>
          </div>
        </div>
      </>
    );
  }

  const productName = productSlug
    ? productSlug
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    : 'Product';

  // Group designs by category and get first design from each
  const designsByCategory = designs.reduce(
    (acc, design) => {
      if (!acc[design.category]) {
        acc[design.category] = design; // Store only the first design
      }
      return acc;
    },
    {} as Record<string, SavedDesignMetadata>,
  );

  const categoryDesigns = Object.values(designsByCategory);

  return (
    <>
      <MobileNavToggle>
        <DesignsTreeNav />
      </MobileNavToggle>

      <div className="min-h-screen overflow-y-auto bg-gradient-to-br from-slate-50 via-white to-slate-100 md:ml-[400px]">
        <div className="container mx-auto max-w-7xl px-8 py-12">
          {/* Elegant Breadcrumb */}
          <nav className="mb-12 flex items-center gap-2 text-sm text-slate-500">
            <Link
              href="/"
              className="font-light tracking-wide transition-colors hover:text-slate-900"
            >
              Home
            </Link>
            <ChevronRightIcon className="h-4 w-4" />
            <Link
              href="/designs"
              className="font-light tracking-wide transition-colors hover:text-slate-900"
            >
              Memorial Designs
            </Link>
            <ChevronRightIcon className="h-4 w-4" />
            <span className="font-medium tracking-wide text-slate-900">
              {productName}
            </span>
          </nav>

          {/* Sophisticated Header */}
          <div className="mb-16 text-center">
            <h1 className="mb-4 font-serif text-5xl font-light tracking-tight text-slate-900">
              {productName}
            </h1>
            <div className="mx-auto mb-6 h-1 w-24 bg-gradient-to-r from-transparent via-slate-400 to-transparent" />
            <p className="mx-auto max-w-2xl text-xl leading-relaxed font-light text-slate-600">
              Explore our curated collection of {categoryDesigns.length}{' '}
              thoughtfully designed categories
            </p>
          </div>

          {/* Category grid */}
          {categoryDesigns.length === 0 ? (
            <div className="py-16 text-center">
              <p className="mb-6 text-lg font-light text-slate-600">
                No designs found for this product type.
              </p>
              <Link
                href="/designs"
                className="inline-flex items-center text-sm font-light tracking-wide text-slate-800 uppercase transition-colors hover:text-slate-900"
              >
                Browse all designs
                <ChevronRightIcon className="ml-2 h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {categoryDesigns.map((design) => {
                const categoryTitle = design.category
                  .split('-')
                  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                  .join(' ');

                return (
                  <Link
                    key={design.category}
                    href={`/designs/${design.productSlug}/${design.category}`}
                    className="group overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:border-slate-300 hover:shadow-2xl"
                  >
                    <div className="p-6">
                      <h3 className="mb-2 font-serif text-xl font-light text-slate-900 transition-colors group-hover:text-slate-700">
                        {categoryTitle}
                      </h3>
                      <div className="flex items-center text-sm font-light tracking-wider text-slate-600 uppercase transition-transform duration-300 group-hover:translate-x-1">
                        <span>View Designs</span>
                        <ChevronRightIcon className="ml-1 h-4 w-4" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
