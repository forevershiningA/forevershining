'use client';

import { Suspense } from 'react';
import DesignerCheckPriceMenuItem from './DesignerCheckPriceMenuItem';
import { useDesignerSceneVisible } from '#/lib/designer-scene-visible';
import DesignerSaveDesignMenuItem from './DesignerSaveDesignMenuItem';
import {
  checkPriceAction,
  saveDesignAction,
} from './designer-navigation-config';
import { useDesignerNavigationRoute } from './useDesignerNavigationRoute';
import UnitCurrencySelects from './UnitCurrencySelects';
import DesignerBrandHeader from '#/components/designer/navigation/DesignerBrandHeader';
import DesignerMenuGroups from '#/components/designer/navigation/DesignerMenuGroups';
import ProductConversionPanel from '#/components/designer/navigation/ProductConversionPanel';
import type { useDesignerNavPanelState } from '#/components/designer/navigation/useDesignerNavPanelState';
import type { useDesignerCanvasVisibility } from '#/components/designer/navigation/useDesignerCanvasVisibility';
import type { useDesignerMenuClick } from '#/components/designer/navigation/useDesignerMenuClick';
import type { useDesignerSaveWorkflow } from '#/components/designer/navigation/useDesignerSaveWorkflow';
import type { useDesignerProductConversion } from '#/components/designer/navigation/useDesignerProductConversion';

type PanelState = Pick<
  ReturnType<typeof useDesignerNavPanelState>,
  'activeFullscreenPanel' | 'setActiveFullscreenPanel'
>;
type WorkflowActions = Pick<
  ReturnType<typeof useDesignerSaveWorkflow>,
  'handleNewDesign' | 'handleProceedToPurchase'
>;
type ConversionState = ReturnType<typeof useDesignerProductConversion>;

type DesignerMainMenuViewProps = {
  productId: string | null;
  panelState: PanelState;
  canvasVisibility: ReturnType<typeof useDesignerCanvasVisibility>;
  handleMenuClick: ReturnType<typeof useDesignerMenuClick>;
  workflowActions: WorkflowActions;
  conversionState: ConversionState;
  isDayTheme: boolean;
  toggleTheme: () => void;
};

export default function DesignerMainMenuView({
  productId,
  panelState,
  canvasVisibility,
  handleMenuClick,
  workflowActions,
  conversionState,
  isDayTheme,
  toggleTheme,
}: DesignerMainMenuViewProps) {
  const { designerHref } = useDesignerNavigationRoute();
  const showActions =
    useDesignerSceneVisible() && canvasVisibility.isCanvasVisible;
  const {
    isOpen: showConvertPanel,
    toggle: handleToggleConvertPanel,
    close: closeConvertPanel,
    selectProduct: handleConvertProductSelect,
    products,
  } = conversionState;

  return (
    <>
      <DesignerBrandHeader isDayTheme={isDayTheme} toggleTheme={toggleTheme} />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-2 md:space-y-0">
        <div className="md:hidden">
          <UnitCurrencySelects />
        </div>
        <ProductConversionPanel
          isOpen={showConvertPanel}
          productId={productId}
          products={products}
          onClose={closeConvertPanel}
          onSelectProduct={handleConvertProductSelect}
        />
        <Suspense fallback={null}>
          <DesignerMenuGroups
            activeFullscreenPanel={panelState.activeFullscreenPanel}
            handleMenuClick={handleMenuClick}
            hasCanvasBeenShown={canvasVisibility.hasCanvasBeenShown}
            isCanvasVisible={canvasVisibility.isCanvasVisible}
            setActiveFullscreenPanel={panelState.setActiveFullscreenPanel}
            showConvertPanel={showConvertPanel}
            closeConvertPanel={closeConvertPanel}
            handleToggleConvertPanel={handleToggleConvertPanel}
            handleProceedToPurchase={workflowActions.handleProceedToPurchase}
            handleNewDesign={workflowActions.handleNewDesign}
          />
        </Suspense>
      </div>
      {showActions && (
        <div
          role="group"
          aria-label="Design actions"
          className="day:border-[#dfd7ca] grid shrink-0 gap-2 border-t border-white/10 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <DesignerSaveDesignMenuItem
            icon={saveDesignAction.icon}
            label={saveDesignAction.name}
            onClick={(event) => handleMenuClick(saveDesignAction.slug, event)}
          />
          <DesignerCheckPriceMenuItem
            icon={checkPriceAction.icon}
            label={checkPriceAction.name}
            href={designerHref(checkPriceAction.slug)}
            onClick={(event) => handleMenuClick(checkPriceAction.slug, event)}
          />
        </div>
      )}
    </>
  );
}
