'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import type { SearchFilters } from '#/lib/ml-search-service';
import {
  EMPTY_FILTERS,
  getMLCategories,
  hasActiveFilters,
} from '#/lib/ml-search-service';

interface DesignSmartSearchProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  resultCount: number;
  totalCount: number;
  isSearching: boolean;
  sortBy: string;
  onSortChange: (sort: string) => void;
}

export default function DesignSmartSearch({
  filters,
  onFiltersChange,
  resultCount,
  totalCount,
  isSearching,
  sortBy,
  onSortChange,
}: DesignSmartSearchProps) {
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState<{
    types: string[];
    styles: string[];
    motifs: string[];
  }>({ types: [], styles: [], motifs: [] });
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getMLCategories().then(setCategories);
  }, []);

  const handleQueryChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onFiltersChange({ ...filters, query: e.target.value });
    },
    [filters, onFiltersChange],
  );

  const handleClear = useCallback(() => {
    onFiltersChange(EMPTY_FILTERS);
    onSortChange('relevance');
    searchRef.current?.focus();
  }, [onFiltersChange, onSortChange]);

  const active = hasActiveFilters(filters);
  const activeFilterCount = [
    filters.mlType,
    filters.mlStyle,
    filters.mlMotif,
    filters.hasPhoto !== null ? 'x' : '',
    filters.hasMotifs !== null ? 'x' : '',
    filters.hasAdditions !== null ? 'x' : '',
  ].filter(Boolean).length;

  return (
    <div className="mb-12">
      {/* Search bar + filter button */}
      <div className="mx-auto flex max-w-3xl items-stretch gap-2">
        {/* Text input */}
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            ref={searchRef}
            type="text"
            value={filters.query}
            onChange={handleQueryChange}
            placeholder="Search designs by name, motif, shape, inscription..."
            className="w-full rounded-xl border border-slate-200 bg-white py-4 pr-10 pl-12 text-base font-light text-slate-900 placeholder-slate-400 shadow-sm transition-all focus:border-slate-300 focus:ring-2 focus:ring-slate-300 focus:outline-none"
          />
          {active && (
            <button
              onClick={handleClear}
              className="absolute top-1/2 right-3 -translate-y-1/2 p-1.5 text-slate-400 transition-colors hover:text-slate-600"
              title="Clear search"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filters button — outside the input */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`relative flex items-center gap-2 rounded-xl border px-4 text-sm font-light shadow-sm transition-all ${
            showFilters || activeFilterCount > 0
              ? 'border-slate-800 bg-slate-800 text-white'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-800'
          }`}
          title="Toggle filters"
        >
          <FunnelIcon className="h-4 w-4" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-semibold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Active filter chips — visible when filters are on but panel is closed */}
      {!showFilters && activeFilterCount > 0 && (
        <div className="mx-auto mt-8 flex max-w-3xl flex-wrap gap-2">
          {filters.mlType && (
            <FilterChip
              label={`Type: ${filters.mlType}`}
              onRemove={() => onFiltersChange({ ...filters, mlType: '' })}
            />
          )}
          {filters.mlStyle && (
            <FilterChip
              label={`Style: ${filters.mlStyle}`}
              onRemove={() => onFiltersChange({ ...filters, mlStyle: '' })}
            />
          )}
          {filters.mlMotif && (
            <FilterChip
              label={`Motif: ${filters.mlMotif}`}
              onRemove={() => onFiltersChange({ ...filters, mlMotif: '' })}
            />
          )}
          {filters.hasPhoto !== null && (
            <FilterChip
              label={filters.hasPhoto ? 'Has Photo' : 'No Photo'}
              onRemove={() => onFiltersChange({ ...filters, hasPhoto: null })}
            />
          )}
          {filters.hasMotifs !== null && (
            <FilterChip
              label={filters.hasMotifs ? 'Has Motifs' : 'No Motifs'}
              onRemove={() => onFiltersChange({ ...filters, hasMotifs: null })}
            />
          )}
          {filters.hasAdditions !== null && (
            <FilterChip
              label={filters.hasAdditions ? 'Has Additions' : 'No Additions'}
              onRemove={() =>
                onFiltersChange({ ...filters, hasAdditions: null })
              }
            />
          )}
        </div>
      )}

      {/* Filter panel */}
      {showFilters && (
        <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Type filter */}
            <div>
              <label className="mb-2 block text-xs font-medium tracking-wider text-slate-500 uppercase">
                Product Type
              </label>
              <select
                value={filters.mlType}
                onChange={(e) =>
                  onFiltersChange({ ...filters, mlType: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:ring-2 focus:ring-slate-300 focus:outline-none"
              >
                <option value="">All Types</option>
                {categories.types.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Style filter */}
            <div>
              <label className="mb-2 block text-xs font-medium tracking-wider text-slate-500 uppercase">
                Style
              </label>
              <select
                value={filters.mlStyle}
                onChange={(e) =>
                  onFiltersChange({ ...filters, mlStyle: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:ring-2 focus:ring-slate-300 focus:outline-none"
              >
                <option value="">All Styles</option>
                {categories.styles.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Motif filter */}
            <div>
              <label className="mb-2 block text-xs font-medium tracking-wider text-slate-500 uppercase">
                Motif Category
              </label>
              <select
                value={filters.mlMotif}
                onChange={(e) =>
                  onFiltersChange({ ...filters, mlMotif: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:ring-2 focus:ring-slate-300 focus:outline-none"
              >
                <option value="">All Motifs</option>
                {categories.motifs.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Feature toggles */}
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs font-medium tracking-wider text-slate-500 uppercase">
              Features:
            </span>
            <ToggleChip
              label="Has Photo"
              value={filters.hasPhoto}
              onChange={(v) => onFiltersChange({ ...filters, hasPhoto: v })}
            />
            <ToggleChip
              label="Has Motifs"
              value={filters.hasMotifs}
              onChange={(v) => onFiltersChange({ ...filters, hasMotifs: v })}
            />
            <ToggleChip
              label="Has Additions"
              value={filters.hasAdditions}
              onChange={(v) => onFiltersChange({ ...filters, hasAdditions: v })}
            />
          </div>
        </div>
      )}

      {/* Results summary + sort */}
      {active && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-light text-slate-600">
            {isSearching ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
                Searching...
              </span>
            ) : (
              <>
                Found{' '}
                <span className="font-medium text-slate-900">
                  {resultCount.toLocaleString()}
                </span>{' '}
                of {totalCount.toLocaleString()} designs
              </>
            )}
          </p>
          <div className="flex items-center gap-4">
            {resultCount > 1 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="sort-select"
                  className="text-xs font-light whitespace-nowrap text-slate-400"
                >
                  Sort by:
                </label>
                <div className="relative">
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => onSortChange(e.target.value)}
                    className="cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pr-7 pl-3 text-sm font-normal text-slate-700 focus:ring-2 focus:ring-slate-300 focus:outline-none"
                  >
                    <option value="relevance">Best Match</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="name-asc">Name: A – Z</option>
                  </select>
                  <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            )}
            {/* Only show when ML/feature filters are active — query text has its own X */}
            {activeFilterCount > 0 && (
              <button
                onClick={handleClear}
                className="text-sm font-light text-slate-500 underline underline-offset-4 transition-colors hover:text-slate-700"
              >
                Clear all filters
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Active filter chip                                                 */
/* ------------------------------------------------------------------ */

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-light text-slate-700">
      {label}
      <button
        onClick={onRemove}
        className="text-slate-400 transition-colors hover:text-slate-600"
        title={`Remove filter: ${label}`}
      >
        <XMarkIcon className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Toggle chip for feature filters                                   */
/* ------------------------------------------------------------------ */

function ToggleChip({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean | null;
  onChange: (v: boolean | null) => void;
}) {
  const handleClick = () => {
    if (value === null) onChange(true);
    else if (value === true) onChange(false);
    else onChange(null);
  };

  return (
    <button
      onClick={handleClick}
      className={`rounded-full border px-3 py-1.5 text-xs font-light tracking-wide transition-all ${
        value === true
          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
          : value === false
            ? 'border-red-300 bg-red-50 text-red-700'
            : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300'
      }`}
    >
      {value === true && '✓ '}
      {value === false && '✕ '}
      {label}
    </button>
  );
}
