'use client';

import { useHeadstoneStore } from '#/lib/headstone-store';

type StainlessSteelOptionsPanelProps = {
  mode: 'corners' | 'holes';
  onBack: () => void;
};

const selectedOptionClass =
  'day:border-[#856325] day:bg-[#856325]/10 day:text-[#674914] border-[#c49a45] bg-[#c49a45]/10 text-[#f2d58b]';
const idleOptionClass =
  'day:bg-white day:text-[#1a1714] day:border-[#dfd7ca] day:hover:border-[#856325] border-white/10 text-gray-300 hover:border-white/20 hover:bg-white/5';

export default function StainlessSteelOptionsPanel({
  mode,
  onBack,
}: StainlessSteelOptionsPanelProps) {
  const ssCorners = useHeadstoneStore((state) => state.ssCorners);
  const setSsCorners = useHeadstoneStore((state) => state.setSsCorners);
  const ssHoles = useHeadstoneStore((state) => state.ssHoles);
  const setSsHoles = useHeadstoneStore((state) => state.setSsHoles);
  const isCorners = mode === 'corners';
  const title = isCorners ? 'Corners' : 'Holes';

  return (
    <div className="day:bg-[#f5f1e8] flex h-full flex-col bg-[#161412]">
      <div className="day:border-[#dfd7ca] grid grid-cols-[1fr_auto_1fr] items-center border-b border-white/10 p-3">
        <button
          type="button"
          onClick={onBack}
          className="day:border-[#dfd7ca] day:bg-white day:text-[#1a1714] justify-self-start rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-white"
        >
          ‹ Menu
        </button>
        <h2 className="day:text-[#1a1714] font-serif text-xl text-white">
          {title}
        </h2>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-4 p-2">
          <p className="day:text-[#1a1714] text-sm font-medium text-white">
            {isCorners ? 'Corner Style' : 'Mounting Holes'}
          </p>
          {isCorners ? (
            <div className="grid grid-cols-2 gap-4">
              {(['straight', 'rounded'] as const).map((corner) => (
                <button
                  key={corner}
                  type="button"
                  onClick={() => setSsCorners(corner)}
                  className={`flex flex-col items-center gap-3 rounded-lg border p-5 transition-all ${ssCorners === corner ? selectedOptionClass : idleOptionClass}`}
                >
                  <svg
                    viewBox="0 0 80 60"
                    className="h-16 w-20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    aria-hidden="true"
                  >
                    <rect
                      x="6"
                      y="6"
                      width="68"
                      height="48"
                      rx={corner === 'rounded' ? 12 : 0}
                    />
                  </svg>
                  <span className="text-sm font-medium">
                    {corner === 'straight' ? 'Straight' : 'Rounded'}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {(['corner', 'side-center', 'none'] as const).map((holes) => (
                <button
                  key={holes}
                  type="button"
                  onClick={() => setSsHoles(holes)}
                  className={`flex items-center gap-4 rounded-lg border p-4 transition-all ${ssHoles === holes ? selectedOptionClass : idleOptionClass}`}
                >
                  <svg
                    viewBox="0 0 80 60"
                    className="h-12 w-16 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    aria-hidden="true"
                  >
                    <rect x="6" y="6" width="68" height="48" />
                    {holes === 'corner' && (
                      <>
                        <circle
                          cx="16"
                          cy="16"
                          r="3.5"
                          fill="currentColor"
                          stroke="none"
                        />
                        <circle
                          cx="64"
                          cy="16"
                          r="3.5"
                          fill="currentColor"
                          stroke="none"
                        />
                        <circle
                          cx="16"
                          cy="44"
                          r="3.5"
                          fill="currentColor"
                          stroke="none"
                        />
                        <circle
                          cx="64"
                          cy="44"
                          r="3.5"
                          fill="currentColor"
                          stroke="none"
                        />
                      </>
                    )}
                    {holes === 'side-center' && (
                      <>
                        <circle
                          cx="16"
                          cy="30"
                          r="3.5"
                          fill="currentColor"
                          stroke="none"
                        />
                        <circle
                          cx="64"
                          cy="30"
                          r="3.5"
                          fill="currentColor"
                          stroke="none"
                        />
                      </>
                    )}
                  </svg>
                  <span className="text-left text-sm font-medium">
                    {holes === 'corner'
                      ? 'Hole on each corner'
                      : holes === 'side-center'
                        ? 'Holes in centre of each side'
                        : 'No drilled holes'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
