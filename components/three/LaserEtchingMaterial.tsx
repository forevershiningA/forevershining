'use client';
import { useLayoutEffect, useRef } from 'react';
import type { ShaderMaterial, Texture } from 'three';
import type { LaserEffect } from '#/lib/laser-etching';

// The source photos are sRGB. Three decodes them to linear RGB on sampling.
// White engraving coverage reveals the polished stone in the shadows.
export default function LaserEtchingMaterial({
  map,
  effect,
  intensity,
  aspect,
}: {
  map: Texture;
  effect: LaserEffect;
  intensity: number;
  aspect: number;
}) {
  const ref = useRef<ShaderMaterial>(null);
  const initial = useRef({
    photo: { value: map },
    strength: { value: intensity },
    ratio: { value: 1 },
    mode: { value: 0 },
  });
  useLayoutEffect(() => {
    const uniforms = ref.current?.uniforms;
    if (!uniforms) return;
    uniforms.photo.value = map;
    uniforms.strength.value = intensity;
    uniforms.ratio.value = aspect / (map.image.width / map.image.height);
    uniforms.mode.value =
      effect === 'landscape' ? 0 : effect === 'relief' ? 1 : 2;
  }, [map, intensity, aspect, effect]);
  return (
    <shaderMaterial
      ref={ref}
      transparent
      depthWrite={false}
      toneMapped={false}
      uniforms={initial.current}
      vertexShader={`varying vec2 coords;
      void main(){coords=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
      fragmentShader={`varying vec2 coords;
      uniform sampler2D photo;
      uniform float strength;
      uniform float ratio;
      uniform int mode;
      void main(){
        vec2 p = coords - 0.5;
        vec2 crop = vec2(min(1.,ratio), min(1.,1./ratio));
        vec4 texel = texture2D(photo, 0.5 + p * crop);
        float gray = dot(linearToOutputTexel(texel).rgb,vec3(.299,.587,.114));
        float coverage = clamp((gray-.08)*1.13,0.,1.);
        if(mode==0){
          coverage *= (1.-smoothstep(.42,.98,coords.y))
                    * (1.-smoothstep(.438,.5,abs(p.x)))
                    * smoothstep(0.,.065,coords.y);
        } else if(mode==1){
          // Catalogue relief renders are isolated on white.
          coverage = pow(gray,.76)*(1.-smoothstep(.947,.996,gray));
        } else {
          coverage *= 1.-smoothstep(.31,.5,length(p));
        }
        float alpha = coverage*texel.a*strength;
        if(alpha<.005) discard;
        gl_FragColor=vec4(.98,.98,.98,alpha);
      }`}
    />
  );
}
