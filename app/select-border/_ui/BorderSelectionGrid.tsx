'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useHeadstoneStore } from '#/lib/headstone-store';
import Image from 'next/image';
import { logger } from '#/lib/logger';

const defaultBorders: {
  id: string;
  name: string;
  displayName?: string;
  image: string | null;
}[] = [
  { id: 'border1', name: 'Border 1', image: 'border1a.svg' },
  { id: 'border2', name: 'Border 2', image: 'border2a.svg' },
  { id: 'border3', name: 'Border 3', image: 'border3a.svg' },
  { id: 'border4', name: 'Border 4', image: 'border4a.svg' },
  { id: 'border5', name: 'Border 5', image: 'border5a.svg' },
  { id: 'border6', name: 'Border 6', image: 'border6a.svg' },
  { id: 'border7', name: 'Border 7', image: 'border7a.svg' },
  { id: 'border8', name: 'Border 8', image: 'border8a.svg' },
  { id: 'border9', name: 'Border 9', image: 'border9a.svg' },
  { id: 'border10', name: 'Border 10', image: 'border10a.svg' },
  { id: 'no-border', name: 'No Border', image: null },
];

export default function BorderSelectionGrid() {
  const router = useRouter();
  const setBorderName = useHeadstoneStore((s) => s.setBorderName);
  const currentBorderName = useHeadstoneStore((s) => s.borderName);
  const storeBorders = useHeadstoneStore((s) => s.borders);
  const productId = useHeadstoneStore((s) => s.productId);
  const shapeUrl = useHeadstoneStore((s) => s.shapeUrl);

  // Use store borders if available (product-specific), otherwise default
  const baseBorders =
    storeBorders.length > 0
      ? storeBorders.map((b) => ({
          id: b.id === '0' ? 'no-border' : b.id,
          name: b.name,
          displayName: b.displayName || b.name,
          image: b.image
            ? b.image.endsWith('a.svg')
              ? b.image
              : b.image.replace('.svg', 'a.svg')
            : null,
        }))
      : defaultBorders;
  const isNonRectangularBronze =
    productId === '5' &&
    Boolean(shapeUrl?.includes('oval_') || shapeUrl?.includes('circle'));
  const borders = isNonRectangularBronze
    ? baseBorders.filter(
        (border) =>
          border.id === 'no-border' ||
          border.displayName === 'Solid' ||
          border.name === 'Border 4',
      )
    : baseBorders;

  useEffect(() => {
    if (
      !currentBorderName ||
      borders.some((border) => border.name === currentBorderName)
    ) {
      return;
    }

    const solidBorder = borders.find(
      (border) => border.displayName === 'Solid' || border.name === 'Border 4',
    );
    if (solidBorder) {
      setBorderName(solidBorder.name);
    }
  }, [borders, currentBorderName, setBorderName]);

  const isStainlessSteel = storeBorders.some(
    (b) => b.category === 'fullcolour',
  );
  const accentColor = isStainlessSteel ? '#C0C0C0' : '#CD7F32';

  const handleBorderSelect = (border: (typeof borders)[0]) => {
    const nameToSet = border.id === 'no-border' ? null : border.name;
    logger.log('Border selected:', {
      id: border.id,
      name: border.name,
      setting: nameToSet,
    });
    setBorderName(nameToSet);
  };

  return (
    <div className="p-6">
      <h2 className="mb-6 text-2xl font-bold" style={{ color: accentColor }}>
        Select Border Style
      </h2>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {borders.map((border) => {
          const isSelected =
            currentBorderName === border.name ||
            (border.id === 'no-border' && !currentBorderName);

          return (
            <button
              key={border.id}
              type="button"
              onClick={() => handleBorderSelect(border)}
              className={`relative aspect-square cursor-pointer rounded-lg transition-all duration-200 ${
                isSelected
                  ? `scale-105 shadow-lg ring-4`
                  : 'ring-1 ring-gray-600 hover:scale-102'
              } bg-gray-800 hover:bg-gray-700`}
              style={
                isSelected
                  ? ({
                      boxShadow: `0 0 20px ${accentColor}66`,
                      outline: `3px solid ${accentColor}`,
                    } as React.CSSProperties)
                  : undefined
              }
            >
              {border.image ? (
                <div className="relative flex h-full w-full items-center justify-center rounded-lg">
                  <div
                    className="absolute inset-4"
                    style={{
                      backgroundColor: accentColor,
                      WebkitMaskImage: `url(/shapes/borders/${border.image})`,
                      maskImage: `url(/shapes/borders/${border.image})`,
                      WebkitMaskRepeat: 'no-repeat',
                      maskRepeat: 'no-repeat',
                      WebkitMaskSize: '82% 82%',
                      maskSize: '82% 82%',
                      WebkitMaskPosition: 'center',
                      maskPosition: 'center',
                    }}
                  />
                  <div
                    className="absolute inset-4 opacity-20"
                    style={{
                      backgroundColor: '#ffffff',
                      WebkitMaskImage: `url(/shapes/borders/${border.image})`,
                      maskImage: `url(/shapes/borders/${border.image})`,
                      WebkitMaskRepeat: 'no-repeat',
                      maskRepeat: 'no-repeat',
                      WebkitMaskSize: '82% 82%',
                      maskSize: '82% 82%',
                      WebkitMaskPosition: 'center',
                      maskPosition: 'center',
                    }}
                  />
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-lg text-gray-400">
                  <span className="text-lg">None</span>
                </div>
              )}

              <div className="pointer-events-none absolute right-0 bottom-0 left-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                <p
                  className={`text-center text-sm font-medium ${isSelected ? 'text-white' : 'text-white'}`}
                  style={isSelected ? { color: accentColor } : undefined}
                >
                  {border.displayName || border.name}
                </p>
              </div>

              {isSelected && (
                <div
                  className="absolute top-2 right-2 rounded-full p-1"
                  style={{ backgroundColor: accentColor }}
                >
                  <svg
                    className="h-5 w-5 text-white"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
