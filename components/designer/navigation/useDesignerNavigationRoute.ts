'use client';

import { architecturalMonument } from '#/lib/architectural-monuments';
import { useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useHeadstoneStore } from '#/lib/headstone-store';
import {
  getDesignerProductBySlug,
  getDesignerProductStepHref,
} from '#/lib/designer-product-routes';
import {
  getDesignerStepSlug,
  isDesignerStepSlug,
} from '#/lib/designer-route-state';

export function useDesignerNavigationRoute() {
  const pathname = usePathname();
  const router = useRouter();
  const designerStepSlug = getDesignerStepSlug(pathname);
  const productId = useHeadstoneStore((state) => state.productId);
  // Quick navigation is available before the product store finishes loading.
  const navigationProductId =
    productId || getDesignerProductBySlug(pathname?.split('/')[1])?.id;
  const model = useHeadstoneStore((s) =>
    architecturalMonument(s.construction?.id),
  );
  const designerHref = useCallback(
    (slug: string) => {
      if (model && slug === 'select-shape') return model.href;
      if (!isDesignerStepSlug(slug)) return '/' + slug;
      const href = getDesignerProductStepHref(slug, navigationProductId);
      return model && slug === 'select-template'
        ? href + '?construction=' + model.id
        : href;
    },
    [navigationProductId, model],
  );

  return { pathname, router, designerStepSlug, productId, designerHref };
}
