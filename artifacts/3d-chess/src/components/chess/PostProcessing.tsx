import { useRef, useState, useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, ChromaticAberration, Vignette, Noise, DepthOfField, GodRays } from '@react-three/postprocessing';
import { BlendFunction, KernelSize } from 'postprocessing';
import * as THREE from 'three';

function SunProxy() {
  const ref = useRef<THREE.Mesh>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ref.current) setReady(true);
  }, []);

  return (
    <>
      <mesh ref={ref} position={[0, 18, 0]}>
        <sphereGeometry args={[0.5, 8, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.0} />
      </mesh>
      {ready && ref.current && (
        <EffectComposer>
          <DepthOfField
            focusDistance={0.02}
            focalLength={0.06}
            bokehScale={3}
          />
          <GodRays
            sun={ref.current}
            blendFunction={BlendFunction.SCREEN}
            samples={40}
            density={0.96}
            decay={0.93}
            weight={0.4}
            exposure={0.5}
            clampMax={1}
            kernelSize={KernelSize.SMALL}
          />
          <Bloom
            intensity={2.0}
            luminanceThreshold={0.25}
            luminanceSmoothing={0.9}
            mipmapBlur
            radius={0.5}
          />
          <ChromaticAberration
            blendFunction={BlendFunction.NORMAL}
            offset={new THREE.Vector2(0.0006, 0.0006)}
            radialModulation={false}
            modulationOffset={0}
          />
          <Noise
            blendFunction={BlendFunction.SOFT_LIGHT}
            opacity={0.12}
          />
          <Vignette
            offset={0.35}
            darkness={0.75}
            eskil={false}
            blendFunction={BlendFunction.NORMAL}
          />
        </EffectComposer>
      )}
    </>
  );
}

export function PostProcessing() {
  return <SunProxy />;
}
