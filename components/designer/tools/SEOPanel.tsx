'use client';

import React, { useState, useMemo, useEffect } from 'react';
import SceneOverlayController from '#/components/designer/overlays/SceneOverlayController';
import { useHeadstoneStore } from '#/lib/headstone-store';
import {
  DESIGN_CATEGORIES,
  type DesignCategory,
  type SavedDesignMetadata,
} from '#/lib/saved-designs-data';
import { MagnifyingGlassIcon, SparklesIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';

export default function SEOPanel() {
  const activePanel = useHeadstoneStore((s) => s.activePanel);
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);

  const [selectedCategory, setSelectedCategory] =
    useState<DesignCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryDesigns, setCategoryDesigns] = useState<SavedDesignMetadata[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(false);

  const isOpen = activePanel === 'designs';

  const handleClose = () => {
    setActivePanel(null);
    setSelectedCategory(null);
    setSearchQuery('');
    setCategoryDesigns([]);
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setSearchQuery('');
  };

  // Auto-hide global loader after 5 seconds as a safety measure
  useEffect(() => {
    if (globalLoading) {
      const timer = setTimeout(() => {
        setGlobalLoading(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [globalLoading]);

  // Load designs dynamically when category is selected
  useEffect(() => {
    if (!selectedCategory) {
      setCategoryDesigns([]);
      return;
    }

    setLoading(true);

    // Dynamic import to avoid loading all designs upfront
    import('#/lib/saved-designs-data')
      .then((module) => {
        const designs = module.getDesignsByCategory(selectedCategory);
        setCategoryDesigns(designs);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Failed to load designs:', error);
        setLoading(false);
      });
  }, [selectedCategory]);

  // Filter designs by search query
  const filteredDesigns = useMemo(() => {
    if (!searchQuery) return categoryDesigns;

    const query = searchQuery.toLowerCase();
    return categoryDesigns.filter(
      (design) =>
        design.title.toLowerCase().includes(query) ||
        design.productName.toLowerCase().includes(query) ||
        design.motifNames.some((m) => m.toLowerCase().includes(query)) ||
        design.category.toLowerCase().includes(query),
    );
  }, [categoryDesigns, searchQuery]);

  if (!isOpen) return null;

  return (
    <>
      {/* Global Loader */}
      {globalLoading && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <div className="h-16 w-16 animate-spin rounded-full border-[6px] border-white/30 border-t-white" />
            <div className="font-mono text-lg text-white">
              Loading design...
            </div>
          </div>
        </div>
      )}

      <SceneOverlayController
        section="ai-designs"
        title={
          selectedCategory
            ? DESIGN_CATEGORIES[selectedCategory].name
            : 'AI Design Ideas'
        }
        persistKey="ai-designs"
        isOpen={isOpen}
        onClose={handleClose}
      >
        <div className="space-y-3">
          {!selectedCategory ? (
            // Category Selection
            <>
              {/* Info Banner */}
              <div className="rounded-lg border border-gray-300 bg-white p-3">
                <div className="flex items-start gap-2">
                  <SparklesIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Browse AI-Generated Design Ideas
                    </p>
                    <p className="mt-1 text-xs text-gray-700">
                      {Object.keys(DESIGN_CATEGORIES).length} categories with
                      thousands of professionally designed templates
                    </p>
                  </div>
                </div>
              </div>

              {/* Categories Grid */}
              <div className="grid grid-cols-1 gap-2">
                {Object.entries(DESIGN_CATEGORIES).map(([slug, category]) => (
                  <button
                    key={slug}
                    onClick={() => setSelectedCategory(slug as DesignCategory)}
                    className="group w-full cursor-pointer rounded-lg bg-black p-4 text-left outline outline-1 outline-gray-700 transition-all hover:shadow-lg hover:outline-gray-500"
                  >
                    <div className="text-base font-semibold text-white group-hover:text-blue-400">
                      {category.name}
                    </div>
                    <div className="mt-1 text-xs text-gray-400 group-hover:text-gray-300">
                      {category.description}
                    </div>
                  </button>
                ))}
              </div>
            </>
          ) : (
            // Design Grid
            <>
              {/* Search */}
              <div className="relative">
                <MagnifyingGlassIcon className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search designs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Design Count */}
              <div className="px-1 text-sm text-gray-600">
                {filteredDesigns.length} design
                {filteredDesigns.length !== 1 ? 's' : ''} found
              </div>

              {loading ? (
                // Loading
                <div className="py-12 text-center">
                  <div className="inline-block h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
                  <p className="mt-2 text-sm text-gray-600">
                    Loading designs...
                  </p>
                </div>
              ) : filteredDesigns.length === 0 ? (
                // No results
                <div className="py-12 text-center">
                  <p className="text-sm text-gray-500">
                    {searchQuery
                      ? 'No designs match your search'
                      : 'No designs in this category'}
                  </p>
                </div>
              ) : (
                // Design Cards
                <div className="grid grid-cols-2 gap-3">
                  {filteredDesigns.slice(0, 20).map((design, index) => (
                    <DesignCard
                      key={design.id}
                      design={design}
                      index={index + 1}
                      totalWithSameTitle={
                        filteredDesigns.filter((d) => d.title === design.title)
                          .length
                      }
                      onClose={handleClose}
                      setGlobalLoading={setGlobalLoading}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </SceneOverlayController>
    </>
  );
}

// Design Card Component
interface DesignCardProps {
  design: SavedDesignMetadata;
  index: number;
  totalWithSameTitle: number;
  onClose: () => void;
  setGlobalLoading: (loading: boolean) => void;
}

function DesignCard({
  design,
  index,
  totalWithSameTitle,
  onClose,
  setGlobalLoading,
}: DesignCardProps) {
  const handleLoadDesign = async () => {
    // Show global loader immediately
    setGlobalLoading(true);

    // Close the panel
    onClose();

    // Try to load the design data to get inscription/motif for better SEO URL
    let urlSuffix = design.slug; // Default to the category slug

    try {
      const response = await fetch(`/data/saved-designs/${design.id}.json`);
      if (response.ok) {
        const designData = await response.json();

        // Try to get first inscription text
        if (designData.inscriptions && designData.inscriptions.length > 0) {
          const firstInscription = designData.inscriptions[0];
          if (firstInscription.text && firstInscription.text.trim()) {
            // Create slug from inscription text (first 3-5 words, max 50 chars)
            const words = firstInscription.text.trim().split(/\s+/).slice(0, 5);
            urlSuffix = words
              .join('-')
              .toLowerCase()
              .replace(/[^a-z0-9-]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
              .substring(0, 50);
          }
        }
        // If no inscription, try to get motif name
        else if (designData.motifs && designData.motifs.length > 0) {
          const firstMotif = designData.motifs[0];
          if (firstMotif.name) {
            urlSuffix = firstMotif.name
              .toLowerCase()
              .replace(/[^a-z0-9-]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
              .substring(0, 50);
          }
        }
      }
    } catch (error) {
      // If loading fails, just use the default slug
      console.warn('Failed to load design data for URL generation:', error);
    }

    // Use requestAnimationFrame to ensure the loader is rendered before navigation
    requestAnimationFrame(() => {
      // Construct the URL with enhanced slug
      const designUrl = `/designs/${design.productSlug}/${design.category}/${design.id}_${urlSuffix}`;

      // Navigate to the design
      window.location.href = designUrl;
    });
  };

  return (
    <div
      className="group cursor-pointer overflow-hidden rounded-lg border border-gray-200 bg-white transition-all hover:border-blue-500 hover:shadow-md"
      onClick={handleLoadDesign}
    >
      {/* Preview Image */}
      <div className="relative aspect-[4/3] bg-gray-800">
        {design.preview !== '/placeholder-memorial.png' ? (
          <Image
            src={design.preview}
            alt={design.title}
            fill
            className="object-cover"
            sizes="200px"
            onError={(e) => {
              // Hide image on error and show placeholder background
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-gray-500">
            <div className="text-center">
              <svg
                className="mx-auto mb-2 h-16 w-16 opacity-30"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                  clipRule="evenodd"
                />
              </svg>
              <div className="text-xs opacity-50">Design Preview</div>
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-2">
        <h4 className="mb-1 line-clamp-1 text-xs font-semibold text-gray-900 group-hover:text-blue-600">
          {totalWithSameTitle > 1 ? `${design.title} ${index}` : design.title}
        </h4>

        {/* Motifs */}
        {design.motifNames && design.motifNames.length > 0 && (
          <div className="mb-1 flex flex-wrap gap-1">
            {design.motifNames.slice(0, 2).map((motif, idx) => (
              <span
                key={idx}
                className="inline-flex items-center rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700"
              >
                {motif}
              </span>
            ))}
          </div>
        )}

        {/* Product Type */}
        <div className="text-xs text-gray-500">{design.productType}</div>
      </div>
    </div>
  );
}
