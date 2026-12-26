'use client';

import StudioProductImage from '#/components/StudioProductImage';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import {
  architecturalMonument,
  monumentFinishes,
  monumentPreview,
  type ArchitecturalMonument,
} from '#/lib/architectural-monuments';
import { createPediment, createTwin } from '#/lib/monument-construction';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { getDesignerTemplateHref } from '#/lib/designer-product-routes';
import { clearLocalDesignDraft } from '#/lib/use-local-design-draft';
import { useCurrency } from '#/lib/use-currency';
import { formatAudPrice } from '#/lib/currency';
import type { ProductPriceSample } from '#/lib/types/pricing';
import UnitCurrencySelects from '#/components/designer/navigation/UnitCurrencySelects';

export default function MonumentFinish({
  modelId,
  prices,
}: {
  modelId: ArchitecturalMonument['id'];
  prices: Record<string, ProductPriceSample>;
}) {
  const model = architecturalMonument(modelId)!;
  const router = useRouter();
  const { currency, rates } = useCurrency();
  const [loading, setLoading] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const current = useHeadstoneStore((s) =>
    s.construction?.id === modelId ? s.productId : null,
  );

  async function choose(id: string) {
    if (loading) return;
    const state = useHeadstoneStore.getState();
    if (
      current !== id &&
      (state.currentProjectId ||
        state.inscriptions.length ||
        state.selectedImages.length ||
        state.selectedAdditions.length ||
        state.selectedMotifs.length ||
        state.selectedEmblems.length ||
        state.construction) &&
      !window.confirm(
        'Start a new monument? Unsaved changes to your current design will be lost.',
      )
    )
      return;
    setLoading(id);
    setFailed(false);
    try {
      if (current !== id || state.productConfigurationReadyId !== id) {
        await clearLocalDesignDraft();
        state.resetDesign();
        await state.setProductId(id);
        const ready = useHeadstoneStore.getState();
        if (ready.productId !== id || ready.productConfigurationReadyId !== id)
          throw new Error('Catalog unavailable');
        ready.setConstruction(
          modelId === 'twin-gable' ? createTwin() : createPediment(),
        );
      }
      if (useHeadstoneStore.getState().construction?.id !== modelId)
        throw new Error('Construction unavailable');
      router.push(getDesignerTemplateHref(id) + '?construction=' + modelId);
    } catch {
      setFailed(true);
      setLoading(null);
    }
  }

  return (
    <main className="day:bg-[#f7f4ee] day:text-[#1a1714] min-h-dvh bg-[#0c0b0a] text-white">
      <div className="mx-auto max-w-5xl px-4 pb-12 sm:px-8">
        <div className="day:border-[#dfd7ca] flex items-center justify-between gap-2 border-b border-white/10 py-4">
          <Link
            href="/select-product"
            className="day:text-[#78541c] inline-flex items-center gap-2 text-sm font-medium text-[#f0d89f] hover:underline"
          >
            <ArrowLeftIcon className="size-4" />
            All products
          </Link>
          <UnitCurrencySelects />
        </div>
        <header className="py-6 sm:py-8">
          <p className="day:text-[#78541c] text-xs font-semibold tracking-widest text-[#f0d89f] uppercase">
            {model.name}
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl">
            Select Finish
          </h1>
          <p className="day:text-[#5a5248] mt-2 text-sm text-white/75">
            Choose a finish for your {model.name} monument, then select a
            template.
          </p>
        </header>
        {failed && (
          <p role="alert" className="mb-4">
            We couldn’t load the monument. Please try again.
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          {monumentFinishes.map((finish) => {
            const sample = prices[modelId + ':' + finish.id];
            return (
              <button
                key={finish.id}
                type="button"
                aria-label={'Select ' + finish.name}
                aria-pressed={current === finish.id}
                disabled={!!loading}
                onClick={() => choose(finish.id)}
                className="group day:border-[#dfd7ca] day:bg-white day:hover:border-[#856325] flex flex-col overflow-hidden rounded-lg border border-white/15 bg-[#161412] text-left hover:border-[#c49a45] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c49a45] disabled:cursor-wait"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <StudioProductImage
                    id={modelId}
                    fallback={monumentPreview(modelId, finish.prefix)}
                    alt=""
                    sizes="(max-width:640px) 100vw, 470px"
                  />
                </div>
                <div className="flex w-full flex-1 flex-col gap-2 p-4">
                  <h2 className="font-serif text-xl">{finish.name}</h2>
                  <p className="day:text-[#5a5248] text-sm text-white/75">
                    {finish.description}
                  </p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                    {sample && (
                      <span className="text-sm">
                        From{' '}
                        <strong className="text-lg">
                          {formatAudPrice(sample.price, currency, rates, 0)}
                        </strong>
                      </span>
                    )}
                    <span className="day:bg-[#856325] day:text-white inline-flex items-center gap-2 rounded-lg bg-[#c49a45] px-3 py-2.5 text-sm font-semibold text-[#121110]">
                      {loading === finish.id ? 'Loading…' : 'Select Template'}{' '}
                      <ArrowRightIcon className="size-4" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
