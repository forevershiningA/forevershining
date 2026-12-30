'use client';
import React from 'react';
import { getDesignTemplates } from '#/lib/designer-templates';
import { useSearchParams } from 'next/navigation';
import { getDesignerSetupHref } from '#/lib/designer-product-routes';
import {
  CircleStackIcon,
  ViewfinderCircleIcon,
} from '@heroicons/react/24/outline';
import { useHeadstoneStore } from '#/lib/headstone-store';
import { data } from '#/app/_internal/_data';
import {
  getDesignerProductById,
  getDesignerProductBySlug,
} from '#/lib/designer-product-routes';
import {
  architecturalMonument,
  monumentFinishes,
} from '#/lib/architectural-monuments';
import SelectSizePanel from '#/components/designer/navigation/SelectSizePanel';
import DesignerBaseOptionMenuItem from '#/components/designer/navigation/DesignerBaseOptionMenuItem';
import DesignerAdvancedMenuActions from '#/components/designer/navigation/DesignerAdvancedMenuActions';
import DesignerMobilePurchaseAction from '#/components/designer/navigation/DesignerMobilePurchaseAction';
import DesignerNewDesignAction from '#/components/designer/navigation/DesignerNewDesignAction';
import DesignerStandardMenuItem, {
  DesignerStepLabel,
} from '#/components/designer/navigation/DesignerStandardMenuItem';
import StainlessSteelOptionMenuItem from '#/components/designer/navigation/StainlessSteelOptionMenuItem';
import DesignerMenuGroupHeader from '#/components/designer/navigation/DesignerMenuGroupHeader';
import { useDesignerNavigationItemStatus } from '#/components/designer/navigation/useDesignerNavigationItemStatus';
import { useDesignerProductCapabilities } from '#/components/designer/navigation/useDesignerProductCapabilities';
import { useMenuAccordionState } from '#/components/designer/navigation/useMenuAccordionState';
import { useHasDesignerCustomizations } from '#/components/designer/navigation/useHasDesignerCustomizations';
import { useDesignerNavigationRoute } from '#/components/designer/navigation/useDesignerNavigationRoute';
import {
  fullscreenPanelSlugs,
  isMenuItemVisible,
  menuGroups,
} from '#/components/designer/navigation/designer-navigation-config';

type Props = {
  activeFullscreenPanel: string | null;
  handleMenuClick: (
    slug: string,
    event: React.MouseEvent,
  ) => void | Promise<void>;
  hasCanvasBeenShown: boolean;
  isCanvasVisible: boolean;
  setActiveFullscreenPanel: (panel: string | null) => void;
  showConvertPanel: boolean;
  closeConvertPanel: () => void;
  handleToggleConvertPanel: (event: React.MouseEvent) => void;
  handleProceedToPurchase: () => Promise<void>;
  handleNewDesign: (event: React.MouseEvent) => void;
};

export default function DesignerMenuGroups({
  activeFullscreenPanel,
  handleMenuClick,
  hasCanvasBeenShown,
  isCanvasVisible,
  setActiveFullscreenPanel,
  showConvertPanel,
  closeConvertPanel,
  handleToggleConvertPanel,
  handleProceedToPurchase,
  handleNewDesign,
}: Props) {
  const { designerStepSlug, productId, designerHref, pathname } =
    useDesignerNavigationRoute();
  const catalog = useHeadstoneStore((s) => s.catalog);
  const selectedMotifId = useHeadstoneStore((s) => s.selectedMotifId);
  const selectedAdditionId = useHeadstoneStore((s) => s.selectedAdditionId);
  const {
    isPlaque,
    hasBorder,
    isStainlessSteelHeadstone,
    isUrn,
    canSelectStainlessGraniteBaseMaterial,
    shouldHideMaterialStep,
    supportsFlowerPots,
  } = useDesignerProductCapabilities({ productId });
  const { activeGroupIndex, openGroup, toggleGroup, expandedSections } =
    useMenuAccordionState(designerStepSlug, pathname);
  const { getItemCount } = useDesignerNavigationItemStatus();
  const construction = useHeadstoneStore((s) => s.construction);
  const hasConstruction = !!construction;
  const shapeName = useHeadstoneStore(({ shapeUrl, shapes }) => {
    if (!shapeUrl) return;
    if (/^(data|blob):/.test(shapeUrl)) return 'Custom shape';
    const file = shapeUrl.split(/[?#]/)[0].split('/').pop();
    return (
      shapes.find((shape) => shape.image?.split('/').pop() === file)?.name ??
      data.shapes.find((shape) => shape.image === file)?.name
    );
  });
  const params = useSearchParams();
  const pendingTemplate =
    designerStepSlug === 'select-shape' ? params.get('template') : null;
  const choosingTemplate =
    designerStepSlug === 'select-template' && params.get('setup') === '1';
  const selectionId = React.useId();
  const selections: Partial<Record<string, string>> = {};
  if (designerStepSlug !== 'select-product') {
    selections['select-product'] =
      architecturalMonument(construction?.id)?.name ??
      getDesignerProductById(productId)?.name ??
      getDesignerProductBySlug(pathname?.split('/')[1])?.name;
  }
  if (productId && designerStepSlug !== 'select-product') {
    if (pendingTemplate)
      selections['select-template'] =
        pendingTemplate === 'blank'
          ? 'Start from scratch'
          : getDesignTemplates(isPlaque, true, productId, null, true).find(
              (t) => t.id === pendingTemplate,
            )?.name;
    else if (!choosingTemplate)
      selections['select-shape'] = construction
        ? monumentFinishes.find((finish) => finish.id === productId)?.name
        : shapeName;
  }
  const hasCustomizations = useHasDesignerCustomizations();
  return (
    <div className="day:divide-[#dfd7ca] day:border-[#dfd7ca] flex flex-col divide-y divide-white/10 border-y border-white/10">
      {menuGroups.map((group, groupIndex) => {
        const isCurrentGroup = groupIndex === activeGroupIndex;
        const isPastGroup = activeGroupIndex > groupIndex;
        return (
          <div key={group.label} className="py-1">
            <DesignerMenuGroupHeader
              label={group.label}
              index={groupIndex}
              isCurrent={isCurrentGroup}
              isPast={isPastGroup}
              isOpen={openGroup === groupIndex}
              onToggle={() => toggleGroup(groupIndex)}
            />

            {/* Group Items — collapsible */}
            <div
              id={`designer-menu-group-${groupIndex}-items`}
              role="region"
              aria-label={group.label}
              aria-hidden={openGroup !== groupIndex}
              inert={openGroup !== groupIndex}
              className={`flex flex-col gap-1 overflow-hidden pl-5 ${
                openGroup !== groupIndex
                  ? 'max-h-0 opacity-0'
                  : 'pb-2 opacity-100'
              }`}
            >
              {group.items.map((item, index) => {
                const Icon = item.icon;
                const isRouteActive =
                  designerStepSlug === item.slug ||
                  pathname === `/${item.slug}` ||
                  Boolean(item.slug && pathname?.startsWith(`/${item.slug}`));
                const isPanelActive = activeFullscreenPanel === item.slug;
                const isActive = isRouteActive || isPanelActive;
                const itemCount = getItemCount(item.slug);

                if (
                  !isMenuItemVisible(item, {
                    productId,
                    hasConstruction,
                    productLaser: catalog?.product?.laser,
                    isPlaque,
                    hasBorder,
                    isStainlessSteelHeadstone,
                    shouldHideMaterialStep,
                  })
                ) {
                  return null;
                }

                if (hasConstruction && item.slug === 'select-shape') {
                  return (
                    <DesignerStandardMenuItem
                      key={item.slug}
                      icon={Icon}
                      slug={item.slug}
                      href={designerHref(item.slug)}
                      label="Finish"
                      selection={selections[item.slug]}
                      isActive={false}
                      isDisabled={false}
                      count={null}
                      isExpanded={false}
                    />
                  );
                }
                // Special handling for Corners — button opens fullscreen panel (like Select Material)
                if (item.slug === 'corners') {
                  const isCornersActive = activeFullscreenPanel === 'corners';
                  return (
                    <StainlessSteelOptionMenuItem
                      key={item.slug}
                      icon={ViewfinderCircleIcon}
                      label={item.name}
                      isActive={isCornersActive}
                      onClick={() =>
                        setActiveFullscreenPanel(
                          isCornersActive ? null : 'corners',
                        )
                      }
                    />
                  );
                }

                // Special handling for Holes — button opens sub-panel (same pattern as Corners)
                if (item.slug === 'holes') {
                  const isHolesActive = activeFullscreenPanel === 'holes';
                  return (
                    <StainlessSteelOptionMenuItem
                      key={item.slug}
                      icon={CircleStackIcon}
                      label={item.name}
                      isActive={isHolesActive}
                      onClick={() =>
                        setActiveFullscreenPanel(isHolesActive ? null : 'holes')
                      }
                    />
                  );
                }

                if (
                  fullscreenPanelSlugs.has(item.slug) &&
                  item.slug !== 'select-material'
                ) {
                  const shouldRenderInlinePanel =
                    item.slug === 'select-size' &&
                    designerStepSlug === 'select-size' &&
                    !selectedMotifId &&
                    !selectedAdditionId &&
                    activeFullscreenPanel === 'select-size';

                  return (
                    <React.Fragment key={item.slug}>
                      <button
                        type="button"
                        data-section={item.slug}
                        aria-label={
                          selections[item.slug] ? item.name : undefined
                        }
                        aria-describedby={
                          selections[item.slug] ? selectionId : undefined
                        }
                        onClick={(e) => handleMenuClick(item.slug, e)}
                        onMouseDown={(e) => e.preventDefault()}
                        style={{
                          caretColor: 'transparent',
                          userSelect: 'none',
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-normal transition-all duration-200 ${
                          isActive
                            ? 'day:border-[#9a742f]/40 day:bg-[#9a742f]/10 day:text-[#78541c] border border-[#c49a45]/40 bg-[#c49a45]/15 text-[#f0d89f] shadow-sm'
                            : 'day:border-transparent day:text-[#5a5248] day:hover:border-[#dfd7ca] day:hover:bg-[#f0ebe1] day:hover:text-[#1a1714] border border-transparent text-white/70 hover:border-white/15 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <Icon className="h-5 w-5 flex-shrink-0" />
                        <DesignerStepLabel
                          label={item.name}
                          selection={selections[item.slug]}
                          selectionId={selectionId}
                          isActive={isActive}
                        />
                      </button>

                      {shouldRenderInlinePanel && (
                        <SelectSizePanel
                          isPlaque={isPlaque}
                          isStainlessSteelHeadstone={isStainlessSteelHeadstone}
                          supportsFlowerPots={supportsFlowerPots}
                          extraClassName="mt-3"
                        />
                      )}
                    </React.Fragment>
                  );
                }

                // Special handling for Select Border - show border selector in sidebar when canvas is visible
                if (item.slug === 'select-border') {
                  return (
                    <DesignerBaseOptionMenuItem
                      key={item.slug}
                      mode="border"
                      icon={Icon}
                      label={item.name}
                      isActive={isActive}
                      isCanvasVisible={isCanvasVisible}
                      productId={productId}
                      canSelectStainlessGraniteBaseMaterial={
                        canSelectStainlessGraniteBaseMaterial
                      }
                      isUrn={isUrn}
                    />
                  );
                }

                // Special handling for Select Material - show material selector in sidebar when canvas is visible
                if (item.slug === 'select-material') {
                  return (
                    <DesignerBaseOptionMenuItem
                      key={item.slug}
                      mode="material"
                      icon={Icon}
                      label={item.name}
                      isActive={isActive}
                      isCanvasVisible={isCanvasVisible}
                      productId={productId}
                      canSelectStainlessGraniteBaseMaterial={
                        canSelectStainlessGraniteBaseMaterial
                      }
                      isUrn={isUrn}
                    />
                  );
                }

                const needsProduct = index >= 2;
                const isDisabled =
                  (needsProduct && !catalog) ||
                  (choosingTemplate && item.slug === 'select-shape');

                return (
                  <React.Fragment key={item.slug}>
                    <DesignerStandardMenuItem
                      icon={Icon}
                      slug={item.slug}
                      href={
                        item.slug === 'select-template'
                          ? pendingTemplate
                            ? getDesignerSetupHref(productId)
                            : designerHref(item.slug)
                          : undefined
                      }
                      label={item.name}
                      isActive={isActive}
                      isDisabled={isDisabled}
                      selection={selections[item.slug]}
                      count={itemCount}
                      isExpanded={Boolean(expandedSections[item.slug])}
                      onClick={(event) => handleMenuClick(item.slug, event)}
                    />
                    {item.slug === 'select-product' && (
                      <DesignerNewDesignAction
                        isVisible={hasCustomizations}
                        onNewDesign={handleNewDesign}
                      />
                    )}
                  </React.Fragment>
                );
              })}
              {group.label === 'Setup' && (
                <>
                  <DesignerAdvancedMenuActions
                    productId={productId}
                    isCanvasAvailable={isCanvasVisible || hasCanvasBeenShown}
                    showConvertPanel={showConvertPanel}
                    onCloseConvertPanel={closeConvertPanel}
                    onToggleConvertPanel={handleToggleConvertPanel}
                  />
                </>
              )}
              {group.label === 'Account' && (
                <DesignerMobilePurchaseAction
                  onPurchase={() => void handleProceedToPurchase()}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
