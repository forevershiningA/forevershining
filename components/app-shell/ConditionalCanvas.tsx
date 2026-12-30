'use client';

import { Suspense, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import SceneOverlayHost from '#/components/designer/overlays/SceneOverlayHost';
import CheckPricePanel from '#/components/designer/quote/CheckPricePanel';
import SEOPanel from '#/components/designer/tools/SEOPanel';
import SceneryToggleButton from '#/components/designer/tools/SceneryToggleButton';
import ErrorBoundary from '#/components/shared/ErrorBoundary';
import { getDesignerStepSlug } from '#/lib/designer-route-state';
import { useSceneOverlayStore } from '#/lib/scene-overlay-store';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { installDesignerAgentBridge } from '#/lib/designer-agent-bridge';

const CanvasLoadingFallback = (
  <div role="status" className="absolute inset-0 grid place-items-center">
    <div className="flex flex-col items-center gap-4">
      <div className="day:border-black/30 day:border-t-black h-12 w-12 animate-spin rounded-full border-4 border-white/30 border-t-white" />
      <p className="day:text-black text-sm text-white">Loading scene...</p>
    </div>
  </div>
);

const ThreeScene = dynamic(() => import('#/components/three/ThreeScene'), {
  ssr: false,
  loading: () => CanvasLoadingFallback,
});

const CropCanvas = dynamic(
  () => import('#/components/designer/canvas/CropCanvas'),
  { ssr: false, loading: () => CanvasLoadingFallback },
);

export default function ConditionalCanvas() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production')
      return installDesignerAgentBridge();
    if (process.env.NEXT_PUBLIC_DESIGNER_MCP_LIVE_TEST !== '1') return;
    const controller = new AbortController();
    let uninstall: (() => void) | undefined;
    void fetch('/api/admin/designer-mcp', {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((response) => {
        if (response.ok && !controller.signal.aborted)
          uninstall = installDesignerAgentBridge(true);
      })
      .catch(() => {});
    return () => {
      controller.abort();
      uninstall?.();
    };
  }, []);
  const pathname = usePathname();
  const designerStepSlug = getDesignerStepSlug(pathname);
  const hideOverlay = useSceneOverlayStore((s) => s.hide);
  const cropCanvasData = useHeadstoneStore((s) => s.cropCanvasData);
  const screenshotMode = useHeadstoneStore((s) => s.screenshotMode);
  const captureRequested = screenshotMode && designerStepSlug !== null;

  // Hide canvas on design pages:
  // /designs/ -> ['designs'] = 1 segment (root page)
  // /designs/bronze-plaque -> ['designs', 'bronze-plaque'] = 2 segments (product type page)
  // /designs/bronze-plaque/husband-memorial -> ['designs', 'bronze-plaque', 'husband-memorial'] = 3 segments (category page)
  // /designs/bronze-plaque/husband-memorial/123_design-name -> ['designs', 'bronze-plaque', 'husband-memorial', '123_design-name'] = 4 segments (individual design page)
  const segments = pathname?.split('/').filter(Boolean) || [];
  const isDesignPage = pathname?.startsWith('/designs') && segments.length >= 1;
  const isMemorialsPage = pathname?.startsWith('/memorials');
  const isProductsPage = pathname?.startsWith('/products');

  // Check if we're on the homepage
  const isHomePage = pathname === '/';
  const isContactPage = pathname === '/contact';

  // Hide canvas on select-product page
  const isSelectProductPage = designerStepSlug === 'select-product';
  const showPickerQuote = useHeadstoneStore(
    (state) =>
      isSelectProductPage &&
      !!state.productId &&
      state.activePanel === 'checkprice',
  );

  // Hide canvas on full-page selection galleries.
  const isSelectionGallery =
    designerStepSlug === 'select-shape' ||
    designerStepSlug === 'select-template';

  // Show canvas on select-material page (used in sidebar flow)
  const isSelectMaterialPage = designerStepSlug === 'select-material';

  // Show canvas on select-additions page (sidebar flow like materials)
  const isSelectAdditionsPage = designerStepSlug === 'select-additions';

  // Show canvas on select-motifs page (sidebar flow like materials)
  const isSelectMotifsPage = designerStepSlug === 'select-motifs';

  // Show canvas on select-emblems page (sidebar flow like materials)
  const _isSelectEmblemsPage = designerStepSlug === 'select-emblems';

  // Show canvas on select-border page (sidebar flow like materials)
  const isSelectBorderPage = designerStepSlug === 'select-border';

  // Show canvas on select-fastening page (Bronze Plaque sidebar flow)
  const isSelectFasteningPage = designerStepSlug === 'select-fastening';

  // Hide canvas on check-price page
  const isCheckPricePage = designerStepSlug === 'check-price';

  // Hide canvas on my-account page and all sub-pages
  const isMyAccountPage =
    pathname === '/my-account' || pathname?.startsWith('/my-account/');

  // Hide canvas on all account area, legal and portal pages
  const isAccountAreaPage =
    pathname === '/my-account' ||
    pathname?.startsWith('/my-account/') ||
    pathname === '/orders' ||
    pathname?.startsWith('/orders/') ||
    pathname === '/account' ||
    pathname?.startsWith('/account/') ||
    pathname === '/privacy' ||
    pathname?.startsWith('/privacy/') ||
    pathname === '/terms' ||
    pathname?.startsWith('/terms/') ||
    pathname === '/login' ||
    pathname?.startsWith('/login/');

  // Hide canvas on admin pages
  const isAdminPage = pathname === '/admin' || pathname?.startsWith('/admin/');

  // Hide canvas on /design/[id] share pages
  const isDesignSharePage = pathname?.startsWith('/design/');

  // Hide canvas on orders page (account-area page, same treatment as my-account)
  const isOrdersPage =
    pathname === '/orders' || pathname?.startsWith('/orders/');

  // Show canvas on select-size page
  const isSelectSizePage = designerStepSlug === 'select-size';

  // Show canvas on inscriptions page
  const isInscriptionsPage = designerStepSlug === 'inscriptions';

  // Show canvas on design-menu page (neutral menu view with canvas)
  const isDesignMenuPage = designerStepSlug === 'design-menu';

  // Close overlay when navigating to pages where canvas is hidden
  useEffect(() => {
    if (
      !pathname ||
      isAccountAreaPage ||
      ((isHomePage ||
        isContactPage ||
        isDesignPage ||
        isMemorialsPage ||
        isProductsPage ||
        isSelectProductPage ||
        isSelectionGallery ||
        isCheckPricePage ||
        isMyAccountPage ||
        isAdminPage ||
        isDesignSharePage ||
        isOrdersPage) &&
        !isSelectSizePage &&
        !isInscriptionsPage &&
        !isSelectMaterialPage &&
        !isSelectAdditionsPage &&
        !isSelectMotifsPage &&
        !isSelectBorderPage &&
        !isSelectFasteningPage &&
        !isDesignMenuPage)
    ) {
      hideOverlay();
    }
  }, [
    pathname,
    isAccountAreaPage,
    isHomePage,
    isContactPage,
    isDesignPage,
    isMemorialsPage,
    isProductsPage,
    isSelectProductPage,
    isSelectionGallery,
    isSelectMaterialPage,
    isSelectAdditionsPage,
    isSelectMotifsPage,
    isSelectBorderPage,
    isSelectFasteningPage,
    isCheckPricePage,
    isMyAccountPage,
    isAdminPage,
    isDesignSharePage,
    isOrdersPage,
    isSelectSizePage,
    isInscriptionsPage,
    isDesignMenuPage,
    hideOverlay,
  ]);

  // An existing design can be quoted from the picker without mounting WebGL.
  if (showPickerQuote && !captureRequested) return <CheckPricePanel />;

  // Also hide when pathname is null (e.g. SSR edge case before router context is ready)
  if (
    !captureRequested &&
    (!pathname ||
      isAccountAreaPage ||
      ((isHomePage ||
        isContactPage ||
        isDesignPage ||
        isMemorialsPage ||
        isProductsPage ||
        isSelectProductPage ||
        isSelectionGallery ||
        isCheckPricePage ||
        isMyAccountPage ||
        isAdminPage ||
        isDesignSharePage ||
        isOrdersPage) &&
        !isSelectSizePage &&
        !isInscriptionsPage &&
        !isSelectMaterialPage &&
        !isSelectAdditionsPage &&
        !isSelectMotifsPage &&
        !isSelectBorderPage &&
        !isSelectFasteningPage &&
        !isDesignMenuPage))
  ) {
    return null;
  }

  return (
    <div
      id="scene-root"
      aria-hidden={captureRequested || undefined}
      className={`fixed inset-0 z-0 lg:left-[var(--designer-sidebar-width,400px)] ${captureRequested ? 'pointer-events-none opacity-0' : ''}`}
    >
      <Suspense fallback={CanvasLoadingFallback}>
        <ErrorBoundary
          fallback={
            <div className="flex min-h-[400px] items-center justify-center rounded-lg border border-red-500/20 bg-red-950/10">
              <div className="flex flex-col items-center gap-4 p-8">
                <div className="text-4xl">⚠️</div>
                <h2 className="text-lg font-semibold text-red-400">
                  Failed to load 3D scene
                </h2>
                <p className="text-sm text-gray-400">
                  Please refresh the page to try again
                </p>
              </div>
            </div>
          }
        >
          <SceneOverlayHost />
          <CheckPricePanel />
          <SEOPanel />
          <SceneryToggleButton />
          {/* Show CropCanvas when cropping, otherwise show ThreeScene */}
          {cropCanvasData && !captureRequested ? (
            <CropCanvas />
          ) : (
            <ThreeScene captureOnly={captureRequested} />
          )}
        </ErrorBoundary>
      </Suspense>
    </div>
  );
}
