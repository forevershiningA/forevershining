'use client';
import { Canvas } from '@react-three/fiber';
import {
  OrbitControls,
  ContactShadows,
  Text,
  useTexture,
} from '@react-three/drei';
import { Suspense, useEffect, useMemo } from 'react';
import { Color, SRGBColorSpace } from 'three';
import { LASER_ETCHED_BLACK_GRANITE_TEXTURE as granite } from '#/lib/headstone-constants';
import SvgHeadstone from '#/components/three/headstone/SvgHeadstone';
import StudioLighting from '#/components/three/StudioLighting';
import { useStudioGranite } from '#/components/three/useStudioGranite';
import type { DesignTemplate } from '#/lib/designer-templates';

type Props = { template: DesignTemplate; shape: string };

// The catalogue motifs are black line art on transparent or white backgrounds.
function Etching({
  item,
}: {
  item: NonNullable<DesignTemplate['artwork']>[number];
}) {
  const map = useTexture(item.path);
  const height = item.size * 0.6;
  const width = Math.min((height * map.image.width) / map.image.height, 0.37);
  return (
    <mesh
      position={[item.point[0] * 0.6, item.point[1] * 0.6, 0]}
      scale-x={item.flipX ? -1 : 1}
    >
      <planeGeometry args={[width, height]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={{
          art: { value: map },
          ink: { value: new Color(item.color).convertLinearToSRGB() },
        }}
        vertexShader={`varying vec2 vUV; void main(){vUV=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`uniform vec3 ink; uniform sampler2D art; varying vec2 vUV; void main(){vec4 c=texture2D(art,vUV); gl_FragColor=vec4(ink, c.a*(1.-c.r));}`}
      />
    </mesh>
  );
}

function Portrait({ index }: { index: number }) {
  const map = useTexture(
    '/images/template-previews/studio/portrait-' + (index % 2) + '.webp',
  );
  return (
    <mesh scale-x={0.83}>
      <circleGeometry args={[0.047, 48]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}

function Sample({ template, shape }: Props) {
  const texture = useStudioGranite(granite, useTexture(granite));
  const base = useMemo(() => {
    const map = texture.clone();
    map.colorSpace = SRGBColorSpace;
    map.needsUpdate = true;
    return map;
  }, [texture]);
  useEffect(() => () => base.dispose(), [base]);
  const fixed = shape.includes('headstone_');
  return (
    <>
      <SvgHeadstone
        url={shape}
        depth={10}
        scale={0.01}
        targetHeight={0.6}
        targetWidth={0.6}
        faceTexture={granite}
        sideTexture={granite}
        preserveTop={!fixed}
        bevel={fixed}
        showSvgEngraving={shape.endsWith('pentagon.svg')}
      >
        {(api) => (
          <group scale={[api.unitsPerMeter, api.unitsPerMeter, 1]}>
            {' '}
            <group position={[0, api.worldHeight / 2, 0.1]}>
              {template.lines.map(([field, x, y, size]) => (
                <Text
                  key={template.id + field}
                  position={[x * 0.6, y * 0.6, 0]}
                  fontSize={size * 0.6}
                  font={
                    template.lettering?.fieldFonts?.[field] ===
                    'Lucida Calligraphy'
                      ? '/fonts/LucidaUnicodeCalligraphy.ttf'
                      : '/fonts/Garamond.ttf'
                  }
                  color={template.lettering?.color ?? '#eee'}
                  material-toneMapped={false}
                  anchorX="center"
                  anchorY="middle"
                >
                  {template.sampleText?.[field]}
                </Text>
              ))}
              {template.artwork?.map((item, i) => (
                <Etching item={item} key={item.path + i} />
              ))}
              {template.photos.map(([x, y], i) => (
                <group
                  scale={
                    (template.lines.find((l) => l[0] === 'name')?.[3] ?? 0.09) *
                    9
                  }
                  position={[x * 0.6, y * 0.6, 0]}
                  key={i}
                >
                  <mesh scale-x={0.83}>
                    <ringGeometry args={[0.047, 0.049, 48]} />
                    <meshBasicMaterial color="#d4c4a4" />
                  </mesh>
                  <Portrait index={i} />
                </group>
              ))}
            </group>
          </group>
        )}
      </SvgHeadstone>
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[0.76, 0.1, 0.26]} />
        <meshPhysicalMaterial
          map={base}
          roughness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.08}
        />
      </mesh>
      <ContactShadows
        position={[0, -0.101, 0]}
        scale={2}
        far={0.55}
        opacity={0.55}
        frames={2}
        blur={2}
      />
    </>
  );
}

export default function LaserTemplatePreview(props: Props) {
  const cross = props.shape.endsWith('/headstone_25.svg');
  const center = cross ? 0.47 : 0.25;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, center + 0.09, cross ? 3.04 : 1.9], fov: 25 }}
      fallback={<p>3D preview unavailable.</p>}
    >
      <StudioLighting />
      <Suspense fallback={null}>
        <Sample {...props} />
      </Suspense>
      <OrbitControls
        target={[0, center, 0]}
        enablePan={false}
        minDistance={1.1}
        maxDistance={cross ? 4 : 2.5}
        minPolarAngle={1}
        maxPolarAngle={Math.PI / 2}
        minAzimuthAngle={-1.1}
        maxAzimuthAngle={1.1}
      />
    </Canvas>
  );
}
