'use client';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Shape, CanvasTexture, SRGBColorSpace } from 'three';
import {
  buildTwin,
  newTwin,
  tablets,
  twinDraft,
  type TwinDraft,
} from '#/lib/monument-twin';

function Lettering({
  name,
  dates,
  width,
  height,
}: {
  name: string;
  dates: string;
  width: number;
  height: number;
}) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = Math.round((1024 * height) / width);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff4cb';
    ctx.textAlign = 'center';
    ctx.font = '84px Georgia';
    ctx.fillText(name, 512, canvas.height * 0.43, 920);
    ctx.font = '54px Georgia';
    ctx.fillText(dates, 512, canvas.height * 0.55, 920);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [name, dates, width, height]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[width / 2, height / 2, 1]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial transparent map={map} />
    </mesh>
  );
}
function Stone({
  part,
  draft,
  select,
}: {
  part: ReturnType<typeof buildTwin>[number];
  draft: TwinDraft;
  select: (active: TwinDraft['active']) => void;
}) {
  const { x, y, z, w, h, d, profile, round, face } = part;
  const texture = useTexture('/textures/forever/l/Blue-Pearl.webp');
  const shape = useMemo(() => {
    const s = new Shape();
    if (profile.length) {
      s.moveTo(profile[0], profile[1]);
      for (let i = 2; i < profile.length; i += 2)
        s.lineTo(profile[i], profile[i + 1]);
      s.closePath();
    }
    return s;
  }, [profile]);
  return (
    <group
      position={[x, z, -y]}
      onClick={
        face
          ? (e) => {
              if (e.delta < 5) {
                e.stopPropagation();
                select(face);
              }
            }
          : undefined
      }
    >
      <mesh position={profile.length ? [0, 0, -d] : [w / 2, h / 2, -d / 2]}>
        {profile.length ? (
          <extrudeGeometry args={[shape, { depth: d, bevelEnabled: false }]} />
        ) : round ? (
          <cylinderGeometry args={[w / 2, w / 2, h, 48]} />
        ) : (
          <boxGeometry args={[w, h, d]} />
        )}
        <meshStandardMaterial
          map={profile.length ? null : texture}
          color={profile.length ? '#545863' : 'white'}
          roughness={0.42}
          emissive={draft.active === face ? '#373021' : 'black'}
        />
      </mesh>
      {face && <Lettering {...draft.faces[face]} width={w} height={h} />}
    </group>
  );
}
const key = 'twin-gable-preview-v1';

export default dynamic(() => Promise.resolve(TwinPreview), { ssr: false });

function TwinPreview() {
  const [draft, set] = useState(newTwin);
  const [status, message] = useState('');
  const { active, dimensionsMm: size, faces } = draft;
  const parts = useMemo(() => buildTwin(size), [size]);
  function change(patch: Partial<TwinDraft>) {
    set({ ...draft, ...patch });
    message('');
  }
  function persist(save: boolean) {
    try {
      if (save) {
        localStorage.setItem(key, JSON.stringify(draft));
        message('Saved locally');
      } else {
        set(twinDraft.parse(JSON.parse(localStorage.getItem(key) ?? 'null')));
        message('Restored');
      }
    } catch {
      message(save ? 'Save failed' : 'No valid local design');
    }
  }
  return (
    <main className="fixed inset-0 z-[9999] grid grid-rows-[1fr_auto] bg-stone-200 text-stone-900 md:grid-cols-[1fr_320px] md:grid-rows-1">
      <div className="min-h-0 min-w-0">
        <Canvas
          frameloop="demand"
          camera={{ position: [2.3, 2.3, 6.6], fov: 36 }}
        >
          <hemisphereLight intensity={2.2} />
          <directionalLight position={[4, 6, 3]} intensity={3} />
          <Suspense fallback={null}>
            <group
              scale={0.001}
              position={[-size.width / 2000, -1.15, size.length / 2000]}
            >
              {parts.map((part) => (
                <Stone
                  key={part.name}
                  part={part}
                  draft={draft}
                  select={(active) => change({ active })}
                />
              ))}
            </group>
          </Suspense>
          <OrbitControls makeDefault />
        </Canvas>
      </div>
      <section className="max-h-[50dvh] space-y-3 overflow-auto bg-white p-5 md:max-h-screen md:pt-14">
        <h1 className="font-serif text-2xl">Twin Gable · Preview</h1>
        {tablets.map((id, i) => (
          <button
            key={id}
            className="mr-2 rounded border p-2 aria-pressed:bg-stone-800 aria-pressed:text-white"
            aria-pressed={active === id}
            onClick={() => change({ active: id })}
          >
            {i ? 'Right' : 'Left'}
          </button>
        ))}
        {(['name', 'dates'] as const).map((field) => (
          <label key={field} className="block first-letter:uppercase">
            {field}
            <input
              className="block w-full border p-1"
              maxLength={40}
              value={faces[active][field]}
              onChange={(e) =>
                change({
                  faces: {
                    ...faces,
                    [active]: { ...faces[active], [field]: e.target.value },
                  },
                })
              }
            />
          </label>
        ))}
        {(['width', 'length', 'height'] as const).map((field, i) => (
          <label className="block first-letter:uppercase" key={field}>
            {field} · {size[field]} mm
            <input
              className="block w-full"
              type="range"
              min={[2500, 2200, 2400][i]}
              max={[3000, 2800, 2900][i]}
              value={size[field]}
              onChange={(e) =>
                change({
                  dimensionsMm: { ...size, [field]: e.target.valueAsNumber },
                })
              }
            />
          </label>
        ))}
        <button className="mr-3 underline" onClick={() => persist(true)}>
          Save locally
        </button>
        <button className="underline" onClick={() => persist(false)}>
          Restore
        </button>
        <p role="status">{status}</p>
      </section>
    </main>
  );
}
