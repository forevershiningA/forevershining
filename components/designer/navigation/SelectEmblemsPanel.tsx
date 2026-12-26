'use client';

import { useHeadstoneStore } from '#/lib/headstone-store';
import { loadEmblems } from '#/app/_internal/_emblems-loader';
import EmblemOverlayPanel from '#/components/designer/panels/EmblemOverlayPanel';
import EmblemSelectionGrid from '#/app/select-emblems/_ui/EmblemSelectionGrid';

export default function SelectEmblemsPanel() {
  const activePanel = useHeadstoneStore((s) => s.activePanel);
  const selectedEmblemId = useHeadstoneStore((s) => s.selectedEmblemId);
  const emblems = loadEmblems();

  return (
    <div className="flex h-full flex-col">
      {activePanel === 'emblem' && selectedEmblemId && (
        <div className="day:border-[#dfd7ca] mb-3 border-b border-white/10 px-1 pb-3">
          <EmblemOverlayPanel />
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-hidden">
        <EmblemSelectionGrid emblems={emblems} />
      </div>
    </div>
  );
}
