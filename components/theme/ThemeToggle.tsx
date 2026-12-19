'use client';

import { usePathname } from 'next/navigation';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { isDesignerRoutePath } from '#/lib/designer-route-state';
import { useTheme } from './ThemeProvider';

/** Theme control rendered globally or inline inside page navigation. */
export function ThemeToggle({ inline = false }: { inline?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const isDay = theme === 'day';

  // Float toggle is hidden where inline headers provide it, or on designer routes
  if (pathname?.startsWith('/designs') && !inline) return null;
  if (pathname === '/' && !inline) return null;
  if (pathname === '/contact' && !inline) return null;
  if (pathname?.startsWith('/memorials') && !inline) return null;
  if (isDesignerRoutePath(pathname) && pathname !== '/' && !inline) return null;

  const accountRoutePrefixes = [
    '/my-account',
    '/orders',
    '/account',
    '/privacy',
    '/terms',
  ];
  if (
    accountRoutePrefixes.some((prefix) => pathname?.startsWith(prefix)) &&
    !inline
  ) {
    return null;
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label={isDay ? 'Switch to night mode' : 'Switch to day mode'}
      title={isDay ? 'Night mode' : 'Day mode'}
      className={
        inline
          ? 'day:border-[#bdb4a6] day:text-[#1d1a17] day:hover:border-[#7b5a20] day:hover:bg-white/45 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/20 text-[#f4eee4] transition-colors hover:border-[#cfac6c] hover:bg-white/10'
          : 'day:border-[#D7B356]/50 day:bg-white/90 day:text-amber-700 day:hover:border-[#D7B356]/80 day:hover:bg-white day:hover:text-amber-800 fixed top-5 left-5 z-[9999] flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#1a1208]/80 text-white/60 shadow-md backdrop-blur-sm transition-[background-color,border-color,color] duration-200 hover:border-white/40 hover:bg-[#1a1208]/95 hover:text-white'
      }
    >
      {isDay ? (
        <MoonIcon className="h-4 w-4" aria-hidden="true" />
      ) : (
        <SunIcon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
