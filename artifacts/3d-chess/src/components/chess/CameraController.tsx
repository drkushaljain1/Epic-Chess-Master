import { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useChessStore } from '@/game/store';

export function CameraController() {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  const { gameState } = useChessStore();
  const breathRef = useRef(0);

  useEffect(() => {
    camera.position.set(0, 11, 10);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  useFrame((state) => {
    breathRef.current = state.clock.elapsedTime;
    if (controlsRef.current) {
      const t = breathRef.current;
      const target = controlsRef.current.target;
      target.y = Math.sin(t * 0.3) * 0.05;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.06}
      minDistance={5}
      maxDistance={22}
      maxPolarAngle={Math.PI / 2.1}
      minPolarAngle={0.2}
      target={[0, 0, 0]}
      rotateSpeed={0.5}
      zoomSpeed={0.7}
    />
  );
}
