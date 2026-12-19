'use client';

import React from 'react';
import { useHeadstoneStore } from '#/lib/headstone-store';

export default function CheckPriceButton() {
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActivePanel('checkprice');
  };

  return (
    <button
      onClick={handleClick}
      className="fixed right-6 bottom-6 z-50 bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-green-700"
      title="Check Price"
    >
      CHECK PRICE
    </button>
  );
}
