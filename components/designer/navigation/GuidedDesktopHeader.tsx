'use client';

import { useId, useRef, useState } from 'react';
import { menuGroups } from './designer-navigation-config';
import {
  Squares2X2Icon,
  ChevronDownIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/react/24/outline';
import { GuidedQuickNavItems } from '#/components/designer/navigation/GuidedQuickNavItems';

type GuidedDesktopHeaderProps = {
  isDayTheme: boolean;
  toggleTheme: () => void;
  title: string | undefined;
  activeFullscreenPanel: string | null;
  currentSlugFromPathname: string;
  guidedQuickNavSlugs: string[];
  productId: string | null;
  showBackToListButton: boolean;
  onBackToMenu: () => void;
  onBackToList: () => void;
  onNavigate: (slug: string) => void | Promise<void>;
};

export default function GuidedDesktopHeader({
  isDayTheme,
  toggleTheme,
  title,
  activeFullscreenPanel,
  currentSlugFromPathname,
  guidedQuickNavSlugs,
  productId,
  showBackToListButton,
  onBackToMenu,
  onBackToList,
  onNavigate,
}: GuidedDesktopHeaderProps) {
  const [stepsOpen, setStepsOpen] = useState(false);
  const stepsId = useId();
  const stepsButton = useRef<HTMLButtonElement>(null);
  const headerButtonClass =
    'day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] day:hover:border-[#9a742f] day:hover:bg-[#f7f4ee] day:hover:text-[#9a742f] day:shadow-sm inline-flex shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-xs font-semibold text-white/80 transition-all hover:border-[#c49a45]/70 hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--designer-focus)]';

  const setup = menuGroups.find((group) => group.label === 'Setup');
  const design: string[] = [];
  const personalisation: string[] = [];
  const actions: string[] = [];
  for (const slug of guidedQuickNavSlugs) {
    if (slug === 'check-price' || slug === 'save-design') actions.push(slug);
    else if (setup?.items.some((item) => item.slug === slug)) design.push(slug);
    else personalisation.push(slug);
  }
  const shortcuts = (slugs: string[]) => (
    <GuidedQuickNavItems
      slugs={slugs}
      activeSlug={activeFullscreenPanel ?? currentSlugFromPathname}
      productId={productId}
      variant="desktop"
      onBeforeNavigate={() => setStepsOpen(false)}
      onNavigate={onNavigate}
    />
  );
  return (
    <div className="day:border-[#dfd7ca] day:bg-[#f5f1e8] @container relative hidden shrink-0 border-b border-white/10 bg-[#161412] px-5 py-3 md:block [@media(max-height:750px)]:py-1">
      <div className="flex min-h-9 items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToMenu}
          className={`${headerButtonClass} h-9 gap-1.5 px-3`}
        >
          <svg
            className="h-3 w-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Menu
        </button>

        <h2 className="day:text-[#1a1714] min-w-0 text-center font-serif text-xl leading-tight font-normal tracking-[-0.02em] text-white">
          {title}
        </h2>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            isDayTheme ? 'Switch to night mode' : 'Switch to day mode'
          }
          title={isDayTheme ? 'Night mode' : 'Day mode'}
          className={`${headerButtonClass} h-9 w-9`}
        >
          {isDayTheme ? (
            <MoonIcon className="h-5 w-5" aria-hidden="true" />
          ) : (
            <SunIcon className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>
      {showBackToListButton && (
        <button
          onClick={onBackToList}
          className={`${headerButtonClass} mt-2 h-9 gap-1.5 px-3`}
        >
          <Squares2X2Icon className="h-3 w-3" aria-hidden="true" />
          List
        </button>
      )}
      {guidedQuickNavSlugs.length > 0 && (
        <nav
          aria-label="Configuration actions"
          className="day:border-[#dfd7ca] mt-2 space-y-2 border-t border-white/10 pt-2 [@media(max-height:750px)]:mt-1 [@media(max-height:750px)]:space-y-1 [@media(max-height:750px)]:pt-1"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && stepsOpen) {
              setStepsOpen(false);
              stepsButton.current?.focus();
            }
          }}
        >
          <div className="flex items-center gap-2">
            {design.length + personalisation.length > 0 && (
              <button
                type="button"
                ref={stepsButton}
                aria-expanded={stepsOpen}
                aria-controls={stepsId}
                onClick={() => setStepsOpen((open) => !open)}
                className={`${headerButtonClass} h-8 gap-1.5 px-2.5 text-[11px]`}
              >
                <Squares2X2Icon className="size-4" aria-hidden="true" />
                Steps
                <ChevronDownIcon
                  aria-hidden="true"
                  className={`size-3 transition-transform ${stepsOpen ? 'rotate-180' : ''}`}
                />
              </button>
            )}
            {actions.length > 0 && (
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-2">
                {shortcuts(actions)}
              </div>
            )}
          </div>
          <div id={stepsId} hidden={!stepsOpen} className="space-y-3 pt-1">
            {[
              { label: 'Design', slugs: design },
              { label: 'Personalisation', slugs: personalisation },
            ].map(
              ({ label, slugs }) =>
                slugs.length > 0 && (
                  <div key={label} role="group" aria-label={label}>
                    <div className="day:text-[#766b5b] mb-1 text-[10px] font-semibold tracking-[0.12em] text-white/60 uppercase">
                      {label}
                    </div>
                    <div
                      className="grid gap-1"
                      style={{
                        gridTemplateColumns: `repeat(${slugs.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {shortcuts(slugs)}
                    </div>
                  </div>
                ),
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
