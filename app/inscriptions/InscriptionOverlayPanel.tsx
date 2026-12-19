'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import SceneOverlayController from '#/components/designer/overlays/SceneOverlayController';
import { useHeadstoneStore, Line } from '#/lib/headstone-store';
import TailwindSlider from '#/ui/TailwindSlider';
import Loader from '#/ui/loader';
import { data } from '#/app/_internal/_data';
import {
  getDefaultInscriptionFont,
  isStainlessHeadstoneProduct,
} from '#/lib/stencil-fonts';

/* --------------------------- types + helpers --------------------------- */

const FONTS = data.fonts;

/* --------------------------- component --------------------------- */

export default function InscriptionOverlayPanel() {
  const pathname = usePathname();
  const lines = useHeadstoneStore((s) => s.inscriptions);
  const updateLineStore = useHeadstoneStore((s) => s.updateInscription);
  const duplicateInscription = useHeadstoneStore((s) => s.duplicateInscription);
  const deleteInscription = useHeadstoneStore((s) => s.deleteInscription);
  const addInscriptionLine = useHeadstoneStore((s) => s.addInscriptionLine);

  const incomingText = useHeadstoneStore((s) => s.activeInscriptionText);
  const setActiveInscriptionText = useHeadstoneStore(
    (s) => s.setActiveInscriptionText,
  );
  const selectedInscriptionId = useHeadstoneStore(
    (s) => s.selectedInscriptionId,
  );
  const closeInscriptions = useHeadstoneStore((s) => s.closeInscriptions);
  const activePanel = useHeadstoneStore((s) => s.activePanel);
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);
  const inscriptionMinHeight = useHeadstoneStore((s) => s.inscriptionMinHeight);
  const inscriptionMaxHeight = useHeadstoneStore((s) => s.inscriptionMaxHeight);
  const setFontLoading = useHeadstoneStore((s) => s.setFontLoading);
  const showInscriptionColor = useHeadstoneStore((s) => s.showInscriptionColor);
  const inscriptionCost = useHeadstoneStore((s) => s.inscriptionCost);
  const productId = useHeadstoneStore((s) => s.productId);
  const catalog = useHeadstoneStore((s) => s.catalog);

  const activeId = selectedInscriptionId;
  const active = lines.find((l) => l.id === activeId) ?? null;

  const defaultFont = getDefaultInscriptionFont(productId, catalog);
  const usesStencilFonts = isStainlessHeadstoneProduct(productId, catalog);
  const availableFonts = React.useMemo(
    () =>
      FONTS.filter((font) =>
        usesStencilFonts
          ? font.category === 'stencil'
          : font.category !== 'stencil',
      ),
    [usesStencilFonts],
  );

  const [selectedFont, setSelectedFont] = useState(active?.font || defaultFont);
  const [overlayFontLoading, setOverlayFontLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'font' | 'color'>('font');

  // Update selectedFont when active inscription changes
  useEffect(() => {
    if (active?.font) {
      setSelectedFont(active.font);
    }
  }, [active?.font, active?.id]);

  useEffect(() => {
    if (active?.font) return;
    if (!availableFonts.some((font) => font.name === selectedFont)) {
      setSelectedFont(defaultFont);
    }
  }, [active?.font, availableFonts, defaultFont, selectedFont]);

  // Close inscription panel when on select-shape page
  useEffect(() => {
    if (pathname === '/select-shape' && activePanel === 'inscription') {
      setActivePanel(null);
    }
  }, [pathname, activePanel, setActivePanel]);

  const preloadFont = useCallback(async (fontName: string) => {
    const font = FONTS.find((f) => f.name === fontName);
    if (!font) return;

    const base = font.image.replace(/\.(otf|ttf|woff|woff2)$/i, '');
    const woff2Url = `/fonts/${base}.woff2`;
    const fallbackUrl = `/fonts/${font.image}`;

    try {
      // Try woff2 first for better performance
      await fetch(woff2Url);
    } catch {
      try {
        // Fallback to original format
        await fetch(fallbackUrl);
      } catch (error) {
        console.error('Failed to preload font:', fontName, error);
      }
    }
  }, []);

  useEffect(() => {
    if (!active) {
      setActiveInscriptionText('');
    }
  }, [active, setActiveInscriptionText]);

  const updateLine = useCallback(
    (id: string, patch: Partial<Line>) => {
      updateLineStore(id, patch);
    },
    [updateLineStore],
  );

  const handleAddNewLine = useCallback(() => {
    const maxY = lines.length > 0 ? Math.max(...lines.map((l) => l.yPos)) : 0;
    const lastLine = lines.find((l) => l.yPos === maxY);
    const offset = lastLine ? lastLine.sizeMm / 10 + 5 : 0;
    const newY = maxY + offset;
    const text = incomingText.trim() || 'New line';
    addInscriptionLine({ text, font: selectedFont, yPos: newY });
  }, [lines, addInscriptionLine, incomingText, selectedFont]);

  // Only hide if a different panel is active (not inscription)
  if (activePanel !== 'inscription' && activePanel !== null) {
    return null;
  }

  // When activePanel is 'inscription' or null, show the panel
  const shouldBeOpen = activePanel === 'inscription';

  return (
    <SceneOverlayController
      section="inscriptions"
      title="Edit Inscription"
      persistKey="inscriptions"
      isOpen={shouldBeOpen}
      onClose={closeInscriptions}
    >
      <div className="space-y-4 bg-gray-900/50 p-4">
        <div>
          <label
            htmlFor="inscriptionTextInput"
            className="mb-1 block text-xs font-semibold text-violet-300"
          >
            Inscription Text
          </label>
          <input
            id="inscriptionTextInput"
            data-inscriptions-auto-focus
            className="w-full rounded-lg border border-violet-400/60 bg-transparent px-3 py-2 ring-0 outline-none focus:border-violet-300"
            value={incomingText ?? ''}
            onChange={(e) => {
              setActiveInscriptionText(e.target.value);
              if (active) {
                updateLine(active.id, { text: e.target.value });
              }
            }}
            placeholder="Type here…"
          />
        </div>

        <div className="flex space-x-2">
          {active ? (
            <>
              <button
                className="flex-1 cursor-pointer rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700 focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 focus:outline-none"
                onClick={() => {
                  if (active) {
                    duplicateInscription(active.id);
                  }
                }}
              >
                Duplicate
              </button>
              <button
                className="flex-1 cursor-pointer rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:outline-none"
                onClick={() => {
                  if (active) {
                    deleteInscription(active.id);
                  }
                }}
              >
                Delete
              </button>
            </>
          ) : (
            <button
              className="flex-1 cursor-pointer rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:outline-none"
              onClick={handleAddNewLine}
            >
              Add New Line
            </button>
          )}
        </div>

        {/* Tabs for font and color (only show tabs if color is available) */}
        {showInscriptionColor && (
          <div>
            <div className="day:border-gray-200 flex gap-2 border-b border-white/20">
              <button
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'font'
                    ? 'day:border-amber-500 day:text-amber-600 border-b-2 border-violet-400 text-violet-300'
                    : 'day:text-gray-500 day:hover:text-gray-900 text-white/70 hover:text-white'
                }`}
                onClick={() => setActiveTab('font')}
              >
                Select Font
              </button>
              <button
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'color'
                    ? 'day:border-amber-500 day:text-amber-600 border-b-2 border-violet-400 text-violet-300'
                    : 'day:text-gray-500 day:hover:text-gray-900 text-white/70 hover:text-white'
                }`}
                onClick={() => setActiveTab('color')}
              >
                Select Color
              </button>
            </div>
          </div>
        )}

        {/* Font Selection - show if no tabs OR if font tab is active */}
        {(!showInscriptionColor || activeTab === 'font') && (
          <div>
            <label
              htmlFor="inscriptionFontSelect"
              className="mb-1 block text-xs text-white/70"
            >
              {showInscriptionColor ? '' : 'Select Font'}
            </label>
            <div className="relative">
              <select
                id="inscriptionFontSelect"
                className="day:bg-white day:text-gray-900 w-full appearance-none rounded-md border border-white/15 bg-neutral-900 px-3 py-2 pr-8 text-sm text-white outline-none"
                value={active?.font ?? selectedFont}
                onChange={async (e) => {
                  const font = e.target.value;
                  setOverlayFontLoading(true);
                  setFontLoading(true); // Store for scene loader
                  const start = Date.now();
                  try {
                    await preloadFont(font);
                  } catch (error) {
                    console.error('Font preload failed:', error);
                  }
                  const elapsed = Date.now() - start;
                  const minTime = 500;
                  const remaining = Math.max(0, minTime - elapsed);
                  setTimeout(() => {
                    setOverlayFontLoading(false);
                    setFontLoading(false);
                    if (active) {
                      updateLine(active.id, { font });
                    } else {
                      setSelectedFont(font);
                    }
                  }, remaining);
                }}
              >
                {availableFonts.map((f) => (
                  <option
                    key={f.id}
                    value={f.name}
                    className="bg-white text-gray-900"
                  >
                    {f.name}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-white/50">
                ▾
              </span>
            </div>
            {overlayFontLoading && (
              <div className="mt-2 flex justify-center">
                <Loader />
              </div>
            )}

            {/* Size and Rotation sliders in the font tab */}
            <div className="mt-4 space-y-4">
              <TailwindSlider
                label="Size"
                value={active?.sizeMm ?? 30}
                min={inscriptionMinHeight}
                max={inscriptionMaxHeight}
                step={1}
                onChange={(v) => active && updateLine(active.id, { sizeMm: v })}
                unit="mm"
              />
              <TailwindSlider
                label="Rotation"
                value={active?.rotationDeg ?? 0}
                min={-180}
                max={180}
                step={1}
                onChange={(v) =>
                  active && updateLine(active.id, { rotationDeg: v })
                }
                unit="°"
              />
            </div>
          </div>
        )}

        {/* Color Selection - only show if color tab is active */}
        {showInscriptionColor && activeTab === 'color' && (
          <div>
            <div className="mb-4 grid grid-cols-2 gap-1">
              <div
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-white/20 p-2 transition-colors hover:bg-white/10"
                onClick={() => {
                  if (active) updateLine(active.id, { color: '#c99d44' });
                }}
              >
                <div
                  className="h-5 w-5 rounded-md border border-white/20"
                  style={{ backgroundColor: '#c99d44' }}
                />
                <span className="text-xs">Gold Gilding</span>
              </div>
              <div
                className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-white/20 p-2 transition-colors hover:bg-white/10"
                onClick={() => {
                  if (active) updateLine(active.id, { color: '#eeeeee' });
                }}
              >
                <div
                  className="h-5 w-5 rounded-md border border-white/20"
                  style={{ backgroundColor: '#eeeeee' }}
                />
                <span className="text-xs">Silver Gilding</span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {data.colors.map((color) => (
                <div
                  key={color.id}
                  className="h-6 w-6 cursor-pointer rounded-md border border-white/20"
                  style={{ backgroundColor: color.hex }}
                  onClick={() => {
                    if (active) updateLine(active.id, { color: color.hex });
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="text-right text-lg font-semibold text-white">
          Inscription Cost: ${inscriptionCost.toFixed(2)}
        </div>
      </div>
    </SceneOverlayController>
  );
}
