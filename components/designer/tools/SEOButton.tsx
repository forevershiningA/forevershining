'use client';

import { useHeadstoneStore } from '#/lib/headstone-store';
import { SparklesIcon } from '@heroicons/react/24/outline';

export default function SEOButton() {
  const setActivePanel = useHeadstoneStore((s) => s.setActivePanel);

  const handleClick = () => {
    setActivePanel('designs');
  };

  return (
    <button
      onClick={handleClick}
      className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 px-4 py-2 font-medium text-white shadow-md transition-all hover:from-purple-700 hover:to-blue-700 hover:shadow-lg"
    >
      <SparklesIcon className="h-5 w-5" />
      <span>AI Design Ideas</span>
    </button>
  );
}
