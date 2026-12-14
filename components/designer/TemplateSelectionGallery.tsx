'use client';

import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import UnitCurrencySelects from './navigation/UnitCurrencySelects';
import { laserShapeName } from '#/lib/laser-template-layouts';
import type { DesignTemplate } from '#/lib/designer-templates';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { getDesignerProductStepHref } from '#/lib/designer-product-routes';
import { clearLocalDesignDraft } from '#/lib/use-local-design-draft';
import { useMobileNavStore } from '#/lib/mobile-nav-store';
import { ArrowLeftIcon, PhotoIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import {
  applyDesignerTemplate,
  getDesignTemplates,
  previewTemplateLine,
  templateMotifPath,
} from '#/lib/designer-templates';

const TEMPLATE_PREVIEW_BASE = '/images/template-previews';
const getPreviewSrc = (name: string) => `${TEMPLATE_PREVIEW_BASE}/${name}.webp`;

const urnTemplatePreviews: Record<string, string | undefined> = {
  'one-person': 'urn-one-person',
  'two-people': 'urn-two-people',
  family: 'urn-family',
};

const photoPreviewColours: Record<string, string | undefined> = {
  'bronze-photo': 'text-[#e2c998]',
  'colour-plaque-photo': 'text-[#302822]',
  'traditional-photo': 'text-[#d8b058]',
  'traditional-monument-photo': 'text-[#d8b058]',
  'traditional-plaque-photo': 'text-[#d8b058]',
  'light-transmitting-photo': 'text-[#25394b]',
  'light-reflective-photo': 'text-[#25394b]',
};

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
  isPlaque,
}: {
  template: DesignTemplate;
  productId: string;
  shapeName?: string;
  isPlaque: boolean;
}) {
  const preview =
    template.preview ??
    (productId === '2350' ? urnTemplatePreviews[template.id] : undefined);
  if (productId === '4' || productId === '124')
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-[#d7c6ae]">
        <Image
          alt=""
          fill
          unoptimized
          className="object-cover"
          src={getPreviewSrc(
            (productId === '124' ? 'studio/traditional/' : 'studio/') +
              (shapeName ?? 'Serpentine').toLowerCase() +
              '/' +
              template.id,
          )}
        />
      </div>
    );
  return (
    <>
      {' '}
      {preview ? (
        <div className="relative aspect-[16/11] overflow-hidden rounded-lg">
          <Image
            src={getPreviewSrc(preview)}
            alt=""
            fill
            unoptimized
            className="object-contain"
          />
          {(template.id === 'photo-plaque' ||
            template.id === 'photo-tribute') && (
            <PhotoIcon
              aria-hidden="true"
              className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed border-current p-1 ${
                template.id === 'photo-tribute'
                  ? `${
                      preview.includes('-monument-')
                        ? 'top-[37%] size-[8%]'
                        : 'top-[39%] size-[12%]'
                    } ${photoPreviewColours[preview] ?? 'text-white/90'}`
                  : `top-[44%] size-[14%] ${photoPreviewColours[preview] ?? 'text-white'}`
              }`}
            />
          )}
        </div>
      ) : (
        <div
          aria-hidden="true"
          className={`relative mx-auto overflow-hidden border border-white/15 bg-[#282522] text-[#e2c998] ${isPlaque ? 'aspect-[4/3] rounded' : 'aspect-[5/4] rounded-t-[22%]'}`}
        >
          {template.lines.map(([field, x, y, size]) => (
            <span
              key={field}
              className="absolute -translate-x-1/2 -translate-y-1/2 font-serif whitespace-nowrap"
              style={{
                left: `${50 + 100 * x}%`,
                top: `${50 - 100 * y}%`,
                fontSize: `clamp(7px, ${size * 30}vw, ${size * 215}px)`,
              }}
            >
              {previewTemplateLine(field)}
            </span>
          ))}
          {template.photos.map(([x, y]) => (
            <PhotoIcon
              key={`${x},${y}`}
              className="absolute size-[16%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed border-current p-0.5"
              style={{ left: `${50 + 100 * x}%`, top: `${50 - 100 * y}%` }}
            />
          ))}
          <Image
            src={templateMotifPath}
            alt=""
            width={16}
            height={16}
            unoptimized
            className="absolute size-[13%] -translate-x-1/2 -translate-y-1/2 object-contain invert"
            style={{
              left: `${50 + 100 * template.motif[0]}%`,
              top: `${50 - 100 * template.motif[1]}%`,
            }}
          />
        </div>
      )}
    </>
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
  const [captureIndex, setCaptureIndex] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const studioGallery = productId === '4' || productId === '124';
  const shapeName = studioGallery ? laserShapeName(shapeUrl) : undefined;
  const isPlaque = catalog?.product.type === 'plaque';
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
  const readyToEdit = !!catalog && !!productId && ready === productId;
  const filtered = studioGallery
    ? templates.filter(filters[filter])
    : templates;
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
    if (template) applyDesignerTemplate(template);
    sessionStorage.removeItem('designer:return-from-menu');
    window.dispatchEvent(
      new CustomEvent('designer:open-menu-group', { detail: 1 }),
    );
    useMobileNavStore.getState().setOpen(false);
    startTransition(() => router.push(designHref));
  }

  return (
    <main className="day:bg-[#f7f4ee] day:text-[#1a1714] min-h-dvh bg-[#0c0b0a] text-white">
      <header className="day:border-[#dfd7ca] day:bg-[#f1ece2] border-b border-white/10 bg-[#161412]">
        <div className="mx-auto max-w-7xl px-4 py-4 md:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 pl-12 lg:pl-0">
            <h1 className="font-serif text-xl sm:text-3xl lg:text-[34px]">
              {isNewDesign ? 'New Design' : 'Select Template'}
            </h1>
            <UnitCurrencySelects className="max-sm:[&_label_span]:sr-only" />
          </div>
          <p className="day:text-[#74551d] mt-3 text-sm font-medium text-[#ecd39b]">
            {catalog?.product.name}
            {shapeName ? ' · ' + shapeName : ''}
          </p>
          <p className="day:text-neutral-700 mt-1 text-sm text-stone-300">
            {isNewDesign
              ? 'Starting a new design clears your unsaved changes.'
              : 'Choose a layout, then personalize the text and details.'}
          </p>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 pb-10 md:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
          <Link
            href={designHref}
            className="day:text-[#78541c] inline-flex min-h-10 items-center gap-1 text-sm text-[#f0d89f] hover:underline"
          >
            <ArrowLeftIcon className="size-4" />
            Back to Design
          </Link>
          {readyToEdit && (
            <button
              type="button"
              disabled={isPending}
              className={outline}
              onClick={() => (hasContent ? setConfirmClear(true) : finish())}
            >
              + Start from scratch
            </button>
          )}
        </div>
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
            {studioGallery && (
              <div
                role="group"
                aria-label="Filter templates"
                className="mb-4 flex flex-wrap gap-1.5"
              >
                {Object.entries(filters)
                  .filter(([, matches]) => templates.some(matches))
                  .map(([name]) => (
                    <button
                      type="button"
                      key={name}
                      onClick={() => setFilter(name)}
                      aria-pressed={filter === name}
                      className="day:border-[#d3c7b5] day:aria-pressed:bg-[#79571f] day:aria-pressed:text-white min-h-9 rounded-full border border-white/25 px-3 text-xs font-medium aria-pressed:bg-[#ecd39b] aria-pressed:text-neutral-950 sm:text-sm"
                    >
                      {name}
                      {name === 'All' ? ' (' + templates.length + ')' : ''}
                    </button>
                  ))}
              </div>
            )}
            {studioGallery && !shapeName && (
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
                    'day:bg-white group relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-[#1a1815] shadow-sm ' +
                    (active === t.id && !isNewDesign
                      ? 'border-[#ac8034] ring-1 ring-[#ac8034]'
                      : 'day:border-[#dfd7ca] border-white/15')
                  }
                >
                  <div className="p-1.5">
                    <Artwork
                      template={t}
                      productId={productId}
                      shapeName={shapeName}
                      isPlaque={isPlaque}
                    />

                    {active === t.id && !isNewDesign && (
                      <span className="absolute top-3 left-3 rounded bg-[#74551d] px-2 py-1 text-xs text-white">
                        Current
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col px-3 pt-1 pb-2 sm:px-4">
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
                      className="day:text-[#74551d] mt-auto min-h-10 cursor-pointer text-left text-xs font-semibold text-[#ecd39b] group-hover:underline after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset sm:text-sm"
                    >
                      Use template →
                    </button>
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
