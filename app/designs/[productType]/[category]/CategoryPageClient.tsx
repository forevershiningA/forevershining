'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getDesignThumbnail } from '#/lib/design-studio-images';
import type {
  DesignCategory,
  SavedDesignMetadata,
} from '#/lib/saved-designs-data';
import { isDesignIndexable } from '#/lib/design-publication';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import MobileNavToggle from '#/components/shared/MobileNavToggle';
import DesignsTreeNav from '#/components/designs/DesignsTreeNav';
import { extractTotalPrice } from '#/lib/extract-price';
import {
  extractDesignSpecs,
  type DesignSpecs,
} from '#/lib/extract-design-specs';

/**
 * Format slug for display - convert kebab-case to Title Case
 * e.g., "your-life-was-a-blessing-your-memory-a-treasure" → "Your Life Was a Blessing Your Memory a Treasure"
 */
function formatSlugForDisplay(slug: string): string {
  if (!slug) return 'Memorial Design';

  return slug
    .split('-')
    .map((word, index) => {
      // Don't capitalize very short words (articles, prepositions) unless they're the first word
      if (word.length <= 2 && index > 0) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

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

/**
 * Format design title with shape name separated by dash
 * e.g., "curved-gable-gods-garden" → "Curved Gable - Gods Garden"
 */
function formatDesignTitle(design: SavedDesignMetadata): string {
  const slug = design.slug;
  const shapeName = design.shapeName;

  if (!shapeName) {
    return formatSlugForDisplay(slug);
  }

  // Find known shape names in the slug
  // Convert shape name to match slug format (lowercase with dashes instead of spaces/underscores)
  const shapeWords = shapeName
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .split('-');
  const slugWords = slug.split('-');

  // Check if slug starts with the shape name
  let shapeEndIndex = 0;
  let matchFound = true;

  for (let i = 0; i < shapeWords.length; i++) {
    if (slugWords[i] !== shapeWords[i]) {
      matchFound = false;
      break;
    }
    shapeEndIndex = i + 1;
  }

  if (matchFound && shapeEndIndex > 0) {
    // Extract the part after shape name
    const remainingWords = slugWords.slice(shapeEndIndex);
    const shapePart = formatShapeName(shapeName);
    const restPart = remainingWords
      .map((word, index) => {
        if (word.length <= 2 && index > 0) {
          return word;
        }
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');

    return restPart ? `${shapePart} - ${restPart}` : shapePart;
  }

  // If shape name not found in slug, just format the slug
  return formatSlugForDisplay(slug);
}

/**
 * Generate varied design descriptions based on shape, product type, and category
 * Returns one of 5 variations to avoid repetition - single sentence format
 */
function generateDesignDescription(
  design: SavedDesignMetadata,
  productSlug: string,
  categoryTitle: string,
): string {
  const shapeName = design.shapeName || 'Standard';
  const productType = productSlug.includes('laser')
    ? 'laser-etched'
    : productSlug.includes('bronze')
      ? 'bronze'
      : 'traditional engraved';

  // Use design ID to consistently select same variation for each design (not truly random)
  const designHash = design.id
    .split('')
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const variationIndex = designHash % 5;

  const variations = [
    `A classic ${shapeName} ${productType} headstone ideal for ${categoryTitle.toLowerCase()} inscriptions, featuring elegant proportions and timeless design.`,

    `This ${shapeName} memorial offers a distinguished ${productType} finish perfect for ${categoryTitle.toLowerCase()} tributes with traditional styling.`,

    `An elegant ${shapeName} design in ${productType} format, beautifully suited for ${categoryTitle.toLowerCase()} with refined aesthetics.`,

    `This ${shapeName} ${productType} headstone excels at presenting ${categoryTitle.toLowerCase()} inscriptions with graceful symmetry and visual balance.`,

    `A timeless ${shapeName} memorial featuring ${productType} craftsmanship, designed specifically for ${categoryTitle.toLowerCase()} with dignified appeal.`,
  ];

  return variations[variationIndex];
}

interface CategoryPageClientProps {
  productSlug: string;
  category: string;
}

export default function CategoryPageClient({
  productSlug,
  category,
}: CategoryPageClientProps) {
  const router = useRouter();
  const [designs, setDesigns] = useState<SavedDesignMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [designPrices, setDesignPrices] = useState<Record<string, string>>({});
  const [designSpecs, setDesignSpecs] = useState<Record<string, DesignSpecs>>(
    {},
  );

  useEffect(() => {
    // Get designs for this category
    import('#/lib/saved-designs-data').then(({ getDesignsByCategory }) => {
      const categoryDesigns = getDesignsByCategory(category as DesignCategory);
      // Filter by product slug and sort alphabetically by formatted title
      const filtered = categoryDesigns
        .filter((d) => d.productSlug === productSlug && isDesignIndexable(d))
        .sort((a, b) =>
          formatDesignTitle(a).localeCompare(formatDesignTitle(b)),
        );
      setDesigns(filtered);
      setLoading(false);
    });
  }, [category, productSlug]);

  // Fetch prices for all designs
  useEffect(() => {
    async function fetchPrices() {
      const prices: Record<string, string> = {};

      for (const design of designs) {
        const price = await extractTotalPrice(design.id, design.mlDir);
        if (price) {
          prices[design.id] = price;
        }
      }

      setDesignPrices(prices);
    }

    if (designs.length > 0) {
      fetchPrices();
    }
  }, [designs]);

  // Fetch design specs (dimensions and granite) for all designs
  useEffect(() => {
    async function fetchSpecs() {
      const specs: Record<string, DesignSpecs> = {};

      for (const design of designs) {
        const designSpec = await extractDesignSpecs(design.id, design.mlDir);
        if (designSpec) {
          specs[design.id] = designSpec;
        }
      }

      setDesignSpecs(specs);
    }

    if (designs.length > 0) {
      fetchSpecs();
    }
  }, [designs]);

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

  const categoryTitle = category
    ? category
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    : 'Category';

  const productName = productSlug
    ? productSlug
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    : 'Product';

  // Get a few example phrases from designs for the subtitle
  const examplePhrases = designs
    .slice(0, 3)
    .map((d) => formatSlugForDisplay(d.slug))
    .join(' • ');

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
              href="/designs"
              className="font-light tracking-wide transition-colors hover:text-slate-900"
            >
              Memorial Designs
            </Link>
            <ChevronRightIcon className="h-4 w-4" />
            <Link
              href={`/designs/${productSlug}`}
              className="font-light tracking-wide transition-colors hover:text-slate-900"
            >
              {productName}
            </Link>
            <ChevronRightIcon className="h-4 w-4" />
            <span className="font-medium tracking-wide text-slate-900">
              {categoryTitle}
            </span>
          </nav>

          {/* Sophisticated Header */}
          <div className="mb-16 text-center">
            <h1 className="mb-4 font-serif text-5xl font-light tracking-tight text-slate-900">
              {categoryTitle}
            </h1>
            <div className="mx-auto mb-6 h-1 w-24 bg-gradient-to-r from-transparent via-slate-400 to-transparent" />
            {examplePhrases && (
              <h2 className="mx-auto mb-4 max-w-4xl text-2xl leading-relaxed font-light text-slate-700 italic">
                {examplePhrases}
              </h2>
            )}
            <p className="mx-auto max-w-2xl text-xl leading-relaxed font-light text-slate-600">
              {designs.length} thoughtfully crafted memorial design
              {designs.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Designs Grid */}
          {designs.length === 0 ? (
            <div className="py-16 text-center">
              <p className="mb-6 text-lg font-light text-slate-600">
                No designs found in this category.
              </p>
              <button
                onClick={() => router.push('/designs')}
                className="inline-flex items-center text-sm font-light tracking-wide text-slate-800 uppercase transition-colors hover:text-slate-900"
              >
                Browse All Designs
                <ChevronRightIcon className="ml-2 h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {designs.map((design) => (
                <div
                  key={design.id}
                  onClick={() => {
                    const designUrl = `/designs/${design.productSlug}/${design.category}/${design.slug}`;
                    router.push(designUrl);
                  }}
                  className="group cursor-pointer overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-300 hover:border-slate-300 hover:shadow-2xl"
                >
                  {/* 3D Preview Image */}
                  <div className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white">
                    <img
                      src={getDesignThumbnail(design.id)}
                      alt={formatDesignTitle(design)}
                      className="h-56 w-full object-contain p-4"
                      loading="lazy"
                      onError={(e) => {
                        const container = e.currentTarget.parentElement;
                        if (container) container.style.display = 'none';
                      }}
                    />
                  </div>

                  {/* Card Content */}
                  <div className="p-6">
                    <h3 className="mb-2 font-serif text-xl font-light text-slate-900 transition-colors group-hover:text-slate-700">
                      {formatDesignTitle(design)}
                    </h3>

                    {/* Dimensions and Granite */}
                    {designSpecs[design.id] && (
                      <p className="mb-3 text-sm font-light text-slate-600">
                        {designSpecs[design.id].width}mm ×{' '}
                        {designSpecs[design.id].height}mm •{' '}
                        {designSpecs[design.id].graniteName}
                      </p>
                    )}

                    {/* Design Description */}
                    <p className="mb-4 text-sm leading-relaxed font-light text-slate-600">
                      {generateDesignDescription(
                        design,
                        productSlug,
                        categoryTitle,
                      )}
                    </p>

                    {/* Motifs List */}
                    {design.motifNames.length > 0 && (
                      <div className="mb-4">
                        <p className="mb-1 text-xs font-medium tracking-wider text-slate-500 uppercase">
                          Motifs
                        </p>
                        <p className="text-sm font-light text-slate-700">
                          {design.motifNames.join(', ')}
                        </p>
                      </div>
                    )}

                    {/* Elegant badges */}
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                      {design.hasPhoto && (
                        <span className="border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-light tracking-wider text-emerald-700 uppercase">
                          Photo
                        </span>
                      )}
                      {design.hasMotifs && (
                        <span className="border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-light tracking-wider text-amber-700 uppercase">
                          {design.motifNames.length} Motif
                          {design.motifNames.length !== 1 ? 's' : ''}
                        </span>
                      )}
                      {design.hasAdditions && (
                        <span className="border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-light tracking-wider text-orange-700 uppercase">
                          Additions
                        </span>
                      )}
                    </div>

                    {/* Pricing Note */}
                    <div className="mb-4 border-t border-slate-100 pt-4">
                      {designPrices[design.id] ? (
                        <p className="font-serif text-lg text-slate-900">
                          <span className="text-sm font-light text-slate-500">
                            From{' '}
                          </span>
                          {designPrices[design.id]}
                        </p>
                      ) : (
                        <p className="text-xs font-light text-slate-500">
                          <span className="font-medium">Pricing:</span> View
                          detailed pricing and customization options on the
                          design page
                        </p>
                      )}
                    </div>

                    <div className="flex items-center text-sm font-light tracking-wider text-slate-700 uppercase transition-transform duration-300 group-hover:translate-x-1">
                      <span>View Design</span>
                      <ChevronRightIcon className="ml-1 h-4 w-4" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
