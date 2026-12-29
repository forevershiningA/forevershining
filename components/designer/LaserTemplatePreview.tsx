'use client';
import LaserEtchingMaterial from '../three/LaserEtchingMaterial';
import {
  laserDimensions,
  portraitSample,
  type LaserLayer,
} from '#/lib/laser-etching';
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

type Props = { mini?: boolean; template: DesignTemplate; shape: string };

// The catalogue motifs are black line art on transparent or white backgrounds.
function Etching({
  item,
  width,
}: {
  width: number;
  item: NonNullable<DesignTemplate['artwork']>[number];
}) {
  const map = useTexture(item.path);
  const height = item.size * width;
  const artWidth = Math.min(
    (height * map.image.width) / map.image.height,
    0.37,
  );
  return (
    <mesh
      position={[item.point[0] * width, item.point[1] * 0.6, 0]}
      rotation-z={item.rotationZ ?? 0}
      scale-x={item.flipX ? -1 : 1}
    >
      <planeGeometry args={[artWidth, height]} />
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

function LaserSample({ item }: { item: LaserLayer }) {
  const source = useTexture(item.src);
  const map = useMemo(() => {
    const texture = source.clone();
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, [source]);
  useEffect(() => () => map.dispose(), [map]);
  const { widthMm, heightMm, xPos, yPos } = laserDimensions(item, 0.6, 0.6);
  return (
    <mesh position={[xPos, yPos, 0]}>
      <planeGeometry args={[widthMm, heightMm]} />
      <LaserEtchingMaterial
        map={map}
        effect={item.effect}
        intensity={item.intensity}
        aspect={widthMm / heightMm}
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

function Sample({ template, shape, mini }: Props) {
  const width = mini ? 0.4 : 0.6;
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
        targetWidth={width}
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
                  position={[x * width, y * 0.6, 0]}
                  fontSize={size * width}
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
                <Etching width={width} item={item} key={item.path + i} />
              ))}
              {template.laserLayers?.map((item) => (
                <LaserSample key={item.src} item={item} />
              ))}
              {template.id === 'still-waters' ? (
                <LaserSample item={portraitSample} />
              ) : (
                template.photos.map(([x, y], i) => (
                  <group
                    scale={
                      (template.lines.find((l) => l[0] === 'name')?.[3] ??
                        0.09) * 9
                    }
                    position={[x * width, y * 0.6, 0]}
                    key={i}
                  >
                    <mesh scale-x={0.83}>
                      <ringGeometry args={[0.047, 0.049, 48]} />
                      <meshBasicMaterial color="#d4c4a4" />
                    </mesh>
                    <Portrait index={i} />
                  </group>
                ))
              )}
            </group>
          </group>
        )}
      </SvgHeadstone>
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[mini ? 0.56 : 0.76, 0.1, mini ? 0.2 : 0.26]} />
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
