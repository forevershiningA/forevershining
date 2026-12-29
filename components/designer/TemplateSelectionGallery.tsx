'use client';
import { architecturalMonument } from '#/lib/architectural-monuments';
import { getDesignerProductBySlug } from '#/lib/designer-product-routes';
import {
  createPediment,
  createTwin,
  supportsConstruction,
} from '#/lib/monument-construction';

import { useState, useTransition, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useDesignerProductCapabilities } from './navigation/useDesignerProductCapabilities';
import UnitCurrencySelects from './navigation/UnitCurrencySelects';
import {
  studioShape,
  studioPath,
  studioProducts,
  isPet,
} from '#/lib/studio-products';
import { laserShapeName } from '#/lib/laser-template-layouts';
import type { DesignTemplate } from '#/lib/designer-templates';
import { selectTwinSide, useHeadstoneStore } from '#/lib/headstone-store';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';
import { clearLocalDesignDraft } from '#/lib/use-local-design-draft';
import { useMobileNavStore } from '#/lib/mobile-nav-store';
import {
  ArrowLeftIcon,
  CheckIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { useCanvasHistory } from './navigation/useDesignerCanvasVisibility';
import Image from 'next/image';
import {
  applyDesignerTemplate,
  getDesignTemplates,
} from '#/lib/designer-templates';

const TEMPLATE_PREVIEW_BASE = '/images/template-previews';
const getPreviewSrc = (name: string) => `${TEMPLATE_PREVIEW_BASE}/${name}.webp`;

const galleryPaths: Record<string, string> = {
  '4': 'laser-etched-headstone',
  '124': 'traditional-headstone',
  '5': 'bronze-plaque',
  '30': 'laser-colour-plaque',
  '32': 'full-colour-plaque',
  '34': 'traditional-plaque',
  '52': 'stainless-steel-plaque',
  '22': 'mini-headstone',
  '100': 'laser-monument',
  '101': 'traditional-monument',
};
const filters: Record<string, (t: DesignTemplate) => boolean> = {
  All: () => true,
  'One person': (t) => !t.lines.some(([key]) => key === 'secondName'),
  'Two people': (t) => t.lines.some(([key]) => key === 'secondName'),
  'With photo': (t) => t.photos.length > 0,
  'Laser art': (t) => !!t.laserLayers,
  Floral: (t) => !!t.artwork?.some((a) => /rose|flower|botanical/.test(a.path)),
  Faith: (t) => !!t.artwork?.some((a) => /cross|angel/.test(a.path)),
};
const primary =
  'day:bg-[#79571f] day:text-white rounded-md bg-[#ecd39b] px-4 py-3 text-sm font-semibold text-neutral-950 disabled:opacity-50';
const outline =
  'day:border-[#cbbb9d] day:text-[#76541a] rounded-md border border-white/25 px-3 py-2 text-sm text-[#ecd39b] hover:underline';
const LaserTemplatePreview = dynamic(() => import('./LaserTemplatePreview'), {
  ssr: false,
  loading: () => (
    <p role="status" className="p-5 text-neutral-900">
      Loading 3D preview…
    </p>
  ),
});

function Artwork({
  template,
  productId,
  shapeName,
  shapeUrl,
}: {
  template: DesignTemplate;
  productId: string;
  shapeName?: string;
  shapeUrl?: string | null;
}) {
  const prefix =
    productId === '22'
      ? 'studio/mini/'
      : productId === '124'
        ? 'studio/traditional/'
        : 'studio/';
  const path = studioProducts[productId]
    ? studioPath(productId, studioShape(productId, shapeUrl), template.id)
    : prefix +
      (shapeName ?? 'Serpentine').toLowerCase().replaceAll(' ', '-') +
      '/' +
      template.id;
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-[#d7c6ae]">
      <Image
        alt=""
        fill
        unoptimized
        className="object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
        src={getPreviewSrc(path)}
      />
    </div>
  );
}

export default function TemplateSelectionGallery() {
  const router = useRouter();
  const params = useSearchParams();
  const isNewDesign = params.get('new') === '1';
  const catalog = useHeadstoneStore((s) => s.catalog);
  const productId = useHeadstoneStore((s) => s.productId);
  const ready = useHeadstoneStore((s) => s.productConfigurationReadyId);
  const failed = useHeadstoneStore((s) => s.productConfigurationFailedId);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);
  const inscriptions = useHeadstoneStore((s) => s.inscriptions);
  const hasContent = useHeadstoneStore((s) =>
    Boolean(
      s.inscriptions.length ||
        s.selectedMotifs.length ||
        s.selectedImages.length ||
        s.selectedEmblems.length ||
        s.selectedAdditions.length,
    ),
  );
  const [isPending, startTransition] = useTransition();
  const [filter, setFilter] = useState('All');
  const hasCanvasBeenShown = useCanvasHistory();
  const [captureIndex, setCaptureIndex] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const studioGallery =
    productId === '4' || productId === '124' || productId === '22';
  const catalogShape = productId ? studioShape(productId, shapeUrl) : undefined;
  const construction = useHeadstoneStore((s) => s.construction);
  const routeProduct = getDesignerProductBySlug(usePathname().split('/')[1]);
  const requestedModel = supportsConstruction(routeProduct?.id)
    ? architecturalMonument(params.get('construction'))
    : undefined;
  const model = architecturalMonument(construction?.id);
  useEffect(() => {
    if (
      !requestedModel ||
      construction ||
      productId !== routeProduct?.id ||
      ready !== productId ||
      !catalog
    )
      return;
    useHeadstoneStore
      .getState()
      .setConstruction(
        requestedModel.id === 'twin-gable' ? createTwin() : createPediment(),
      );
  }, [
    requestedModel,
    construction,
    productId,
    routeProduct?.id,
    ready,
    catalog,
  ]);
  const shapeName = model
    ? model.name
    : studioGallery
      ? laserShapeName(shapeUrl, productId === '22')
      : catalogShape === 'pet_bowl_outline'
        ? 'Dog Bowl'
        : catalogShape
            ?.replace(/^pet_/, '')
            .replace('_outline', '')
            .split('_')
            .map((word) => word[0].toUpperCase() + word.slice(1))
            .join(' ');
  const { isPlaque, shouldHideMaterialStep } = useDesignerProductCapabilities({
    productId,
  });
  const supportsPhotos = Boolean(
    catalog?.product.additions?.some(({ type }) => type === 'image'),
  );
  const templates = getDesignTemplates(
    isPlaque,
    supportsPhotos,
    productId,
    shapeUrl,
  );
  const active = inscriptions
    .map((line) => /^template:([^:]+):/.exec(line.id)?.[1])
    .find(Boolean);
  const designHref = getDesignerProductStepHref('design-menu', productId);
  const readyToEdit =
    !!catalog &&
    !!productId &&
    ready === productId &&
    (!requestedModel || !!model);
  const filterGroups = [
    ['All', 'One person', 'Two people'],
    ['With photo', 'Floral', 'Faith', 'Laser art'],
  ].map((names) => names.filter((name) => templates.some(filters[name])));
  const availableFilters = filterGroups.flat();
  const currentFilter = availableFilters.includes(filter) ? filter : 'All';
  const filtered = templates.filter(filters[currentFilter]);
  const category = galleryPaths[productId ?? ''];
  // Local thumbnail generation only.
  if (
    process.env.NODE_ENV === 'development' &&
    studioGallery &&
    readyToEdit &&
    params.has('captureGallery')
  ) {
    const list = params.has('portraits')
      ? templates.filter(filters['With photo'])
      : templates;
    const sample = list[captureIndex];
    if (sample)
      return (
        <main>
          <p>· {shapeName}</p>
          <div
            data-template-scene={sample.id}
            data-count={list.length}
            className="aspect-[4/3] w-[640px] overflow-hidden bg-[url('/visuals/designer-studio-cyclorama-warm-stone.webp')] bg-cover bg-center"
          >
            <LaserTemplatePreview
              key={shapeUrl}
              mini={productId === '22'}
              template={sample}
              shape={shapeUrl ?? '/shapes/headstones/serpentine.svg'}
            />
          </div>
          <button
            onClick={() => setCaptureIndex((captureIndex + 1) % list.length)}
          >
            Next template
          </button>
        </main>
      );
  }
  function finish(template?: (typeof templates)[number]) {
    if (isPending) return;
    if (isNewDesign) {
      void clearLocalDesignDraft().catch((error: unknown) =>
        console.error('Unable to clear the local design draft', error),
      );
      useHeadstoneStore.getState().resetDesign();
    } else if (!template) {
      useHeadstoneStore
        .getState()
        .resetDesign({ preserveSetupAndProject: true });
    }
    if (template && construction?.id === 'twin-gable') selectTwinSide('left');
    if (template) applyDesignerTemplate(template);
    sessionStorage.removeItem('designer:return-from-menu');
    useMobileNavStore.getState().setOpen(false);
    const nextHref = getDesignerProductStepHref(
      shouldHideMaterialStep ? 'select-size' : 'select-material',
      productId,
    );
    startTransition(() => router.push(nextHref));
  }

  return (
    <main className="day:bg-[#f7f4ee] day:text-[#1a1714] min-h-dvh bg-[#0c0b0a] text-white">
      <header className="day:border-[#dfd7ca] day:bg-[#f1ece2] border-b border-white/10 bg-[#161412]">
        <div className="mx-auto max-w-7xl px-4 py-4 md:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-2 pl-12 lg:pl-0">
            <div>
              <p className="day:text-[#78541c] text-xs font-semibold tracking-widest text-[#ecd39b] uppercase">
                {catalog?.product.name}
                {shapeName ? ' · ' + shapeName : ''}
              </p>
              <h1 className="mt-1 font-serif text-2xl sm:text-3xl lg:text-[34px]">
                {isNewDesign ? 'New Design' : 'Select Template'}
              </h1>
            </div>
            <UnitCurrencySelects className="max-sm:[&_label_span]:sr-only" />
          </div>
          <p className="day:text-neutral-700 mt-1 text-sm text-stone-300">
            {isNewDesign
              ? 'Starting a new design clears your unsaved changes.'
              : 'Choose a layout and personalize every detail.'}
          </p>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 pb-10 md:px-6 lg:px-8">
        {(model || hasContent || hasCanvasBeenShown || isNewDesign) && (
          <Link
            href={model?.href ?? designHref}
            className="day:text-[#78541c] mt-2 inline-flex min-h-10 items-center gap-1 text-sm text-[#f0d89f] hover:underline"
          >
            <ArrowLeftIcon className="size-4" />
            {model ? 'Back to Finish' : 'Back to Design'}
          </Link>
        )}
        {readyToEdit && (
          <div className="@container/toolbar flex flex-wrap items-center justify-between gap-3 py-4">
            {templates.length > 1 && (
              <div
                role="group"
                aria-label="Filter templates"
                className="flex max-w-full flex-col gap-2 @min-[46rem]/toolbar:flex-row @min-[46rem]/toolbar:items-center @min-[46rem]/toolbar:gap-4"
              >
                {filterGroups.map(
                  (names, index) =>
                    names.length > 0 && (
                      <div
                        key={names[0]}
                        className={
                          index === 0
                            ? 'flex flex-wrap gap-2'
                            : 'day:before:bg-[#cbbb9d] relative flex flex-wrap gap-2 before:absolute before:inset-y-1.5 before:left-0 before:bg-white/25 @min-[46rem]/toolbar:pl-4 @min-[46rem]/toolbar:before:w-px'
                        }
                      >
                        {names.map((name) => (
                          <button
                            type="button"
                            key={name}
                            onClick={() => setFilter(name)}
                            aria-pressed={currentFilter === name}
                            className={`min-h-9 rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors md:text-sm ${currentFilter === name ? 'day:border-[#9a742f] day:bg-[#9a742f] day:text-white border-[#c49a45] bg-[#c49a45] text-[#121110] shadow-sm' : 'day:border-[#d6cebf] day:bg-[#eee8dc]/70 day:text-[#5a5248] day:hover:border-[#9a742f]/50 border-white/15 bg-white/[0.04] text-white/75 hover:border-[#c49a45]/50'}`}
                          >
                            {isPet(productId) && name === 'One person'
                              ? 'One pet'
                              : isPet(productId) && name === 'Two people'
                                ? 'Two pets'
                                : name}
                            <span
                              className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] ${currentFilter === name ? 'day:bg-white/20 bg-black/20' : 'day:bg-[#dfd7ca] bg-white/10'}`}
                            >
                              {templates.filter(filters[name]).length}
                            </span>
                          </button>
                        ))}
                      </div>
                    ),
                )}
              </div>
            )}
            <button
              type="button"
              disabled={isPending}
              className={
                outline +
                ' ml-auto inline-flex items-center gap-1.5 font-semibold'
              }
              onClick={() => (hasContent ? setConfirmClear(true) : finish())}
            >
              <PlusIcon aria-hidden="true" className="size-4" /> Start from
              scratch
            </button>
          </div>
        )}
        {confirmClear && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border p-3">
            <p role="alert">
              Starting from scratch removes your inscriptions, photos and
              decorations.
            </p>
            <button
              type="button"
              className={outline}
              onClick={() => setConfirmClear(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={primary}
              disabled={isPending}
              onClick={() => finish()}
            >
              Clear and continue
            </button>
          </div>
        )}
        {productId && failed === productId ? (
          <p role="alert">Could not load templates for this product.</p>
        ) : !readyToEdit ? (
          <p role="status">Loading templates…</p>
        ) : (
          <>
            {!shapeName && (
              <p className="mb-3 text-sm">
                Cards show a sample shape. Your chosen shape will appear in the
                designer.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3">
              {filtered.map((t) => (
                <article
                  key={t.id}
                  className={
                    'day:bg-white group day:hover:border-[#ac8034] relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-[#1a1815] shadow-sm transition-colors hover:border-[#ac8034] ' +
                    (active === t.id && !isNewDesign
                      ? 'border-[#ac8034] ring-1 ring-[#ac8034]'
                      : 'day:border-[#dfd7ca] border-white/15')
                  }
                >
                  <div className="relative">
                    <Artwork
                      template={t}
                      productId={productId}
                      shapeName={shapeName}
                      shapeUrl={shapeUrl}
                    />

                    {active === t.id && !isNewDesign && (
                      <span className="day:bg-[#9a742f] day:text-white absolute top-2.5 right-2.5 flex size-6 items-center justify-center rounded-full bg-[#c49a45] text-[#121110] shadow-sm">
                        <CheckIcon
                          aria-hidden="true"
                          className="size-4"
                          strokeWidth={2.5}
                        />
                        <span className="sr-only">Current</span>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-3 sm:p-4">
                    <h2 className="font-serif text-base leading-tight sm:text-xl">
                      {t.name}
                    </h2>
                    <p className="day:text-neutral-600 mt-1 hidden text-sm text-stone-300 sm:block">
                      {t.detail}
                    </p>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => finish(t)}
                      aria-label={'Use template: ' + t.name}
                      aria-pressed={active === t.id && !isNewDesign}
                      className="absolute inset-0 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ac8034] disabled:cursor-wait"
                    />
                  </div>
                </article>
              ))}
            </div>
            <aside className="day:border-[#dfd7ca] mt-8 border-t border-white/15 pt-5">
              <h2 className="mb-2 font-serif text-2xl">
                Looking for more inspiration?
              </h2>
              <Link
                target="_blank"
                rel="noopener"
                className="day:text-[#74551d] text-sm text-[#ecd39b] underline underline-offset-4"
                href={category ? '/designs/' + category : '/designs'}
              >
                Browse more designs ↗
              </Link>
            </aside>
          </>
        )}
      </div>
    </main>
  );
}
