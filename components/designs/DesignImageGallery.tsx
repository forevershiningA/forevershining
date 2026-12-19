'use client';

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { DesignDetailImage } from './DesignDetailHeader';

const views = [
  { value: 'main', label: 'Studio view' },
  { value: 'front', label: 'Front view' },
] as const;

type View = (typeof views)[number]['value'];
const Selection = createContext<{
  selected: View;
  select: (view: View) => void;
} | null>(null);

const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function DesignImageSelection({ children }: { children: ReactNode }) {
  const [selected, select] = useState<View>('main');
  return (
    <Selection.Provider value={{ selected, select }}>
      {children}
    </Selection.Provider>
  );
}

export default function DesignImageGallery({
  images,
  title,
}: {
  images: { main: string; front: string };
  title: string;
}) {
  const selection = useContext(Selection);
  const interactive = useSyncExternalStore(
    subscribeToHydration,
    clientSnapshot,
    serverSnapshot,
  );
  if (!selection)
    throw new Error('DesignImageGallery requires DesignImageSelection');
  const { selected, select } = selection;
  const src = images[selected];

  return (
    <figure className="w-full">
      <div className="flex h-[34vh] items-center justify-center sm:h-[45vh]">
        <DesignDetailImage
          src={src}
          title={title}
          view={selected === 'main' ? 'studio view' : 'front view'}
        />
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[#302821]">
        <div role="group" aria-label="Design views" className="flex gap-1">
          {views.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              disabled={!interactive}
              aria-pressed={selected === value}
              onClick={() => select(value)}
              className="min-h-11 rounded-sm px-3 text-sm hover:bg-[#ded6c9] aria-pressed:bg-[#312820] aria-pressed:text-white"
            >
              {label}
            </button>
          ))}
        </div>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
        >
          View full-size image
        </a>
      </figcaption>
    </figure>
  );
}
