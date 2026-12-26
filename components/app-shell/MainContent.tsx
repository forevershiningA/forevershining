'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isDesignerRoutePath } from '#/lib/designer-route-state';
import { isMonumentFinishPage } from '#/lib/architectural-monuments';

export default function MainContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const pathname = usePathname();

  // Check if we're on homepage
  const isHomepage = pathname === '/';

  // Check if we're on any /designs route
  const isDesignsRoute = pathname?.startsWith('/designs');
  const isMemorialsRoute = pathname?.startsWith('/memorials');
  const isProductsRoute = pathname?.startsWith('/products');
  const isAdminRoute = pathname?.startsWith('/admin');
  const isDesignShareRoute = pathname?.startsWith('/design/');

  // Check if we're on a design list page (product or category level)
  const segments = pathname?.split('/').filter((s) => s) || [];
  const _isDesignListPage =
    pathname?.startsWith('/designs/') &&
    (segments.length === 2 || segments.length === 3);

  // Also check if on a category page with /designs/[productType]/[category] structure
  const _isAnyCategoryPage = pathname?.match(/^\/designs\/[^\/]+\/[^\/]+\/?$/);

  useEffect(() => {
    const handler = () => setIsSidebarOpen((s) => !s);
    window.addEventListener('toggle-sidebar', handler);
    return () => window.removeEventListener('toggle-sidebar', handler);
  }, []);

  return (
    <div
      className={
        !isAdminRoute &&
        !isDesignShareRoute &&
        !isDesignsRoute &&
        !isMemorialsRoute &&
        !isProductsRoute &&
        !isHomepage &&
        !isMonumentFinishPage(pathname) &&
        pathname !== '/contact' &&
        isSidebarOpen
          ? isDesignerRoutePath(pathname)
            ? 'lg:pl-[var(--designer-sidebar-width,400px)]'
            : 'lg:pl-[400px]'
          : ''
      }
    >
      {children}
    </div>
  );
}
