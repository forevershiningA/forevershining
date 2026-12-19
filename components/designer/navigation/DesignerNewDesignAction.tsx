import type { MouseEvent } from 'react';
import { ArrowPathIcon } from '@heroicons/react/24/outline';

interface DesignerNewDesignActionProps {
  isVisible: boolean;
  onNewDesign: (event: MouseEvent<HTMLButtonElement>) => void;
}

export default function DesignerNewDesignAction({
  isVisible,
  onNewDesign,
}: DesignerNewDesignActionProps) {
  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={onNewDesign}
      className="day:border-transparent day:text-[#5a5248] day:hover:border-[#dfd7ca] day:hover:bg-[#f0ebe1] day:hover:text-[#1a1714] flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-transparent px-3 py-2 text-left text-sm font-normal text-white/70 transition-all duration-200 hover:border-white/15 hover:bg-white/[0.06] hover:text-white"
    >
      <ArrowPathIcon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
      <span>New Design</span>
    </button>
  );
}
