'use client';

import { useState, useEffect } from 'react';
import {
  type SavedDesignMetadata,
  getDesignsByCategory,
  type DesignCategory,
} from '#/lib/saved-designs-data';
import Image from 'next/image';
import Link from 'next/link';
import { isDesignIndexable } from '#/lib/design-publication';

interface DesignSidebarProps {
  currentDesignId: string;
  category: DesignCategory;
  productSlug: string;
  maxItems?: number;
}

export default function DesignSidebar({
  currentDesignId,
  category,
  productSlug,
  maxItems = 15,
}: DesignSidebarProps) {
  const [designs, setDesigns] = useState<SavedDesignMetadata[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get all designs in this category
    const categoryDesigns = getDesignsByCategory(category);

    // Filter by product slug and exclude current design
    const filtered = categoryDesigns
      .filter(
        (d) =>
          d.productSlug === productSlug &&
          d.id !== currentDesignId &&
          isDesignIndexable(d),
      )
      .slice(0, maxItems);

    setDesigns(filtered);
    setLoading(false);
  }, [category, productSlug, currentDesignId, maxItems]);

  // Format slug to readable text with dash separator after shape name
  const formatSlugToTitle = (slug: string) => {
    const words = slug
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1));

    // List of known shape names
    const shapeNames = [
      'Cropped Peak',
      'Curved Gable',
      'Curved Peak',
      'Curved Top',
      'Half Round',
      'Gable',
      'Left Wave',
      'Peak',
      'Right Wave',
      'Serpentine',
      'Square',
      'Rectangle',
    ];

    // Check if the slug starts with any known shape name
    for (const shapeName of shapeNames) {
      const shapeWords = shapeName.split(' ');
      const slugStart = words.slice(0, shapeWords.length).join(' ');

      if (slugStart === shapeName && words.length > shapeWords.length) {
        // Found a match - add dash separator
        const shapePartFormatted = shapeWords.join(' ');
        const restPart = words.slice(shapeWords.length).join(' ');
        return `${shapePartFormatted} - ${restPart}`;
      }
    }

    // No shape match found, return default formatting
    return words.join(' ');
  };

  const categoryTitle = formatSlugToTitle(category);

  if (loading) {
    return (
      <div className="fixed top-0 left-0 hidden h-screen w-96 overflow-y-auto border-r border-slate-200 bg-white p-6 md:block">
        <div className="flex h-32 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-800" />
        </div>
      </div>
    );
  }

  if (designs.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-0 left-0 hidden h-screen w-96 overflow-y-auto border-r border-slate-200 bg-gradient-to-b from-slate-50 to-white shadow-xl md:block">
      <div className="p-6">
        {/* Header */}
        <div className="mb-8">
          <h2 className="mb-2 font-serif text-xl font-light text-slate-900">
            More {categoryTitle} Designs
          </h2>
          <div className="h-px w-16 bg-slate-300" />
        </div>

        {/* Design List */}
        <div className="space-y-4">
          {designs.map((design) => {
            const designUrl = `/designs/${design.productSlug}/${design.category}/${design.slug}`;
            const displayText = formatSlugToTitle(design.slug);

            return (
              <Link
                key={design.id}
                href={designUrl}
                className="group block overflow-hidden rounded-lg border border-slate-200 bg-white transition-all duration-300 hover:border-slate-300 hover:shadow-lg"
              >
                {/* Thumbnail */}
                <div className="relative h-48 overflow-hidden bg-slate-100">
                  <Image
                    src={design.preview}
                    alt={displayText}
                    fill
                    sizes="384px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                </div>

                {/* Content */}
                <div className="p-4">
                  <h3 className="line-clamp-2 leading-snug font-light text-slate-900 transition-colors group-hover:text-slate-700">
                    {displayText}
                  </h3>

                  {/* Badges */}
                  {(design.hasMotifs ||
                    design.hasPhoto ||
                    design.hasAdditions) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {design.hasMotifs && design.motifNames.length > 0 && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-light text-amber-700">
                          {design.motifNames[0]}
                        </span>
                      )}
                      {design.hasPhoto && (
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-light text-emerald-700">
                          Photo
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {/* View All Link */}
        <div className="mt-8 border-t border-slate-200 pt-6">
          <Link
            href={`/designs/${productSlug}/${category}`}
            className="flex items-center gap-2 text-sm font-light tracking-wider text-slate-600 uppercase transition-colors hover:text-slate-900"
          >
            <span>View All {categoryTitle}</span>
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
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
    </div>
  );
}
