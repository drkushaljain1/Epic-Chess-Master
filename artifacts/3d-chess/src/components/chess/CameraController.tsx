import { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useChessStore } from '@/game/store';
import * as THREE from 'three';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function CameraController() {
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  const { gameState, gameMode, aiThinking } = useChessStore();

  const prevTurn = useRef(gameState.currentTurn);
  const animating = useRef(false);
  const animStart = useRef(0);
  const animFromAzimuth = useRef(0);
  const animToAzimuth = useRef(0);
  const baseAzimuth = useRef(0);

  useEffect(() => {
    camera.position.set(0, 11, 10);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  useEffect(() => {
    if (controlsRef.current) {
      baseAzimuth.current = controlsRef.current.getAzimuthalAngle();
    }
  }, []);

  useEffect(() => {
    if (gameMode === 'pvp') return;
    if (gameState.currentTurn === prevTurn.current) return;
    prevTurn.current = gameState.currentTurn;

    if (controlsRef.current && !animating.current) {
      const controls = controlsRef.current;
      const currentAzimuth = controls.getAzimuthalAngle();
      const isPlayerTurn = (gameMode === 'ai-black' && gameState.currentTurn === 'white') ||
                           (gameMode === 'ai-white' && gameState.currentTurn === 'black');

      animFromAzimuth.current = currentAzimuth;
      animToAzimuth.current = isPlayerTurn ? baseAzimuth.current : baseAzimuth.current + 0.12;
      animating.current = true;
      animStart.current = performance.now();
    }
  }, [gameState.currentTurn, gameMode]);

  useFrame((state) => {
    if (!controlsRef.current) return;
    const t = state.clock.elapsedTime;
    const target = controlsRef.current.target;
    target.y = Math.sin(t * 0.3) * 0.05;

    if (animating.current) {
      const elapsed = (performance.now() - animStart.current) / 1200;
      if (elapsed >= 1) {
        controlsRef.current.setAzimuthalAngle(animToAzimuth.current);
        animating.current = false;
      } else {
        const ease = easeInOutCubic(elapsed);
        const azimuth = animFromAzimuth.current + (animToAzimuth.current - animFromAzimuth.current) * ease;
        controlsRef.current.setAzimuthalAngle(azimuth);
      }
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
