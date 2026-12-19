'use client';

import { useId, useRef, useState } from 'react';
import { BookOpenIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { EPITAPH_CATEGORIES } from '#/lib/epitaphs';
import { DesignerOptionButton } from '#/components/designer/ui/DesignerControl';

type CategoryId = (typeof EPITAPH_CATEGORIES)[number]['id'];

export default function EpitaphLibrary({
  value,
  onInsert,
}: {
  value: string;
  onInsert: (text: string, mode: 'draft' | 'replace') => void;
}) {
  const contentId = useId();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [categoryId, setCategoryId] = useState<CategoryId>('short');
  const [pendingText, setPendingText] = useState<string | null>(null);
  const category = EPITAPH_CATEGORIES.find((item) => item.id === categoryId)!;
  const optionClass = 'rounded-md px-3 py-1.5 text-xs font-semibold';

  const insert = (text: string, mode: 'draft' | 'replace' = 'draft') => {
    dialogRef.current?.close();
    onInsert(text, mode);
  };

  return (
    <div className="shrink-0">
      <DesignerOptionButton
        selected={isOpen}
        aria-expanded={isOpen}
        aria-controls={contentId}
        aria-haspopup="dialog"
        aria-label="Browse epitaphs"
        title="Browse epitaphs"
        onClick={() => {
          dialogRef.current?.showModal();
          setIsOpen(true);
        }}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold"
      >
        <BookOpenIcon className="size-4 shrink-0" aria-hidden="true" />
        <span>Epitaphs</span>
      </DesignerOptionButton>

      <dialog
        ref={dialogRef}
        id={contentId}
        aria-labelledby={titleId}
        onClose={() => {
          setIsOpen(false);
          setPendingText(null);
        }}
        className="day:border-[#dfd7ca] day:bg-[#f7f4ee] day:text-[#1a1714] m-auto w-[calc(100%_-_2rem)] max-w-lg overflow-hidden rounded-xl border border-white/15 bg-[#161412] p-0 text-white shadow-xl backdrop:bg-black/60"
      >
        <div className="flex max-h-[85dvh] flex-col gap-3 p-4 sm:p-5">
          <div className="flex shrink-0 items-center justify-between gap-3">
            <h2 id={titleId} className="font-serif text-lg">
              Browse epitaphs
            </h2>
            <DesignerOptionButton
              selected={false}
              aria-label="Close epitaph library"
              onClick={() => dialogRef.current?.close()}
              className="grid size-10 place-items-center rounded-lg p-0"
            >
              <XMarkIcon className="size-5" aria-hidden="true" />
            </DesignerOptionButton>
          </div>
          <div
            role="group"
            aria-label="Epitaph categories"
            className="flex shrink-0 flex-wrap gap-2"
          >
            {EPITAPH_CATEGORIES.map((item) => (
              <DesignerOptionButton
                key={item.id}
                selected={categoryId === item.id}
                variant="solid"
                onClick={() => {
                  setCategoryId(item.id);
                  setPendingText(null);
                }}
                className={optionClass}
              >
                {item.label}
              </DesignerOptionButton>
            ))}
          </div>
          <ul
            aria-label={`${category.label} epitaphs`}
            className="custom-scrollbar min-h-0 space-y-2.5 overflow-y-auto overscroll-contain pr-1"
          >
            {category.texts.map((text) => (
              <li
                key={text}
                className="day:border-[#dfd7ca] day:bg-white day:shadow-sm rounded-xl border border-white/10 bg-white/[0.04] p-3.5"
              >
                <p className="day:text-[#1a1714] font-serif text-sm leading-relaxed text-white">
                  {text}
                </p>
                {pendingText === text ? (
                  <div
                    role="group"
                    aria-label="Insert epitaph"
                    className="day:border-[#dfd7ca] mt-2.5 space-y-2 border-t border-white/10 pt-2.5"
                  >
                    <p className="day:text-[#6a6156] font-sans text-xs text-stone-300">
                      Your text field already contains text.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <DesignerOptionButton
                        selected={false}
                        variant="solid"
                        className={optionClass}
                        onClick={() => insert(text, 'replace')}
                      >
                        Replace
                      </DesignerOptionButton>
                      <DesignerOptionButton
                        selected={false}
                        className={optionClass}
                        onClick={() =>
                          insert(
                            value.trim()
                              ? `${value.trimEnd()}\n\n${text}`
                              : text,
                          )
                        }
                      >
                        Append
                      </DesignerOptionButton>
                      <DesignerOptionButton
                        selected={false}
                        className={optionClass}
                        onClick={() => setPendingText(null)}
                      >
                        Cancel
                      </DesignerOptionButton>
                    </div>
                  </div>
                ) : (
                  <DesignerOptionButton
                    selected={false}
                    className={`${optionClass} mt-2.5`}
                    onClick={() =>
                      value.trim() ? setPendingText(text) : insert(text)
                    }
                  >
                    Use text
                  </DesignerOptionButton>
                )}
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </div>
  );
}
