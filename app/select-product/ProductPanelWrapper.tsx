'use client';

import React from 'react';
import { useHeadstoneStore } from '#/lib/headstone-store';
import SceneOverlayController from '#/components/designer/overlays/SceneOverlayController';
import ProductCard from '#/ui/product-card';

type Product = { id: string; name: string; image: string; category: string };

export default function ProductPanelWrapper({
  products,
}: {
  products: Product[];
}) {
  const activePanel = useHeadstoneStore((s) => s.activePanel);
  const setSelectedAdditionId = useHeadstoneStore(
    (s) => s.setSelectedAdditionId,
  );
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);

  // Close addition panel when this panel mounts
  React.useEffect(() => {
    if (activePanel === 'addition') {
      setSelectedAdditionId(null);
      setActivePanel(null);
    }
  }, []); // Run once on mount

  // Hide this panel when addition, motif, or inscription panels are active
  const isOpen =
    activePanel !== 'addition' &&
    activePanel !== 'motif' &&
    activePanel !== 'inscription';

  return (
    <SceneOverlayController
      section="product"
      title="Select Product"
      isOpen={isOpen}
    >
      <div className="mb-3 text-sm leading-relaxed md:text-gray-700">
        Choose a product. Click any card to apply it.
      </div>

      <div className="grid w-full grid-cols-3 gap-2 md:grid-cols-4 lg:grid-cols-6">
        {products.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            type="product"
            className="max-w-[128px]"
          />
        ))}
      </div>
    </SceneOverlayController>
  );
}
