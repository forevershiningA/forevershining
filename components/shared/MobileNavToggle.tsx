'use client';

import { useId, useState } from 'react';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';

interface MobileNavToggleProps {
  children: React.ReactNode;
  desktopSidebar?: boolean;
}

export default function MobileNavToggle({
  children,
  desktopSidebar = false,
}: MobileNavToggleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();

  return (
    <>
      {/* Mobile Hamburger Button - Fixed position with highest z-index */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-[9999] rounded-lg bg-slate-900 p-3 text-white shadow-lg transition-colors hover:bg-slate-800 md:hidden"
        aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={isOpen}
        aria-controls={desktopSidebar || isOpen ? panelId : undefined}
      >
        {isOpen ? (
          <XMarkIcon className="h-6 w-6" />
        ) : (
          <Bars3Icon className="h-6 w-6" />
        )}
      </button>

      {/* Mobile Navigation Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[9990] bg-black/50 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
      {(desktopSidebar || isOpen) && (
        <aside
          id={panelId}
          className={`fixed inset-y-0 left-0 z-[9995] w-[min(400px,100vw)] overflow-y-auto bg-white shadow-2xl ${isOpen ? 'block' : 'hidden'} ${desktopSidebar ? 'md:z-10 md:block md:w-[400px] md:shadow-none' : 'md:hidden'}`}
        >
          {children}
        </aside>
      )}
    </>
  );
}
