import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function GameEnvironment() {
  return (
    <>
      {/* Deep space background */}
      <color attach="background" args={['#06030f']} />
      <fog attach="fog" args={['#06030f', 30, 120]} />

      {/* Dramatic lighting */}
      <ambientLight intensity={0.15} color="#2244aa" />

      {/* Main dramatic key light - golden */}
      <directionalLight
        position={[8, 12, 6]}
        intensity={2.5}
        color="#ffe0a0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={50}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.002}
      />

      {/* Purple rim light */}
      <directionalLight
        position={[-6, 8, -8]}
        intensity={1.2}
        color="#aa44ff"
      />

      {/* Blue fill from below - dramatic underlight */}
      <pointLight position={[0, -2, 0]} intensity={1.5} color="#2244cc" distance={12} decay={2} />

      {/* Atmospheric corner lights */}
      <pointLight position={[-8, 6, -8]} intensity={1.0} color="#660088" distance={15} decay={2} />
      <pointLight position={[8, 6, 8]} intensity={0.8} color="#884400" distance={15} decay={2} />

      {/* Board highlight */}
      <spotLight
        position={[0, 15, 0]}
        intensity={2.0}
        angle={Math.PI / 6}
        penumbra={0.5}
        color="#ffffff"
        target-position={[0, 0, 0]}
        castShadow
      />
    </>
  );
}

export function StarField() {
  const starsRef = useRef<THREE.Points>(null);

  const positions = (() => {
    const count = 2000;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 50 + Math.random() * 100;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
    }
    return pos;
  })();

  useFrame((state) => {
    if (starsRef.current) {
      starsRef.current.rotation.y = state.clock.elapsedTime * 0.005;
    }
  });

  return (
    <points ref={starsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.15}
        color="#aaaaff"
        sizeAttenuation
        transparent
        opacity={0.8}
        depthWrite={false}
      />
    </points>
  );
}

export function GroundPlane() {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    (meshRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.08 + Math.sin(t * 0.3) * 0.02;
  });

  return (
    <group>
      {/* Reflective ground */}
      <mesh ref={meshRef} position={[0, -0.3, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial
          color="#0a0618"
          roughness={0.1}
          metalness={0.9}
          emissive="#220044"
          emissiveIntensity={0.08}
        />
      </mesh>

      {/* Glowing runes on the ground */}
      {[0, 1, 2, 3].map(i => {
        const angle = (i / 4) * Math.PI * 2;
        const r = 6;
        return (
          <RuneCircle
            key={i}
            position={[Math.cos(angle) * r, -0.28, Math.sin(angle) * r]}
            rotation={i * Math.PI / 2}
          />
        );
      })}
    </group>
  );
}

function RuneCircle({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    meshRef.current.rotation.z = t * 0.2 + rotation;
    (meshRef.current.material as THREE.MeshBasicMaterial).opacity = 0.15 + Math.sin(t * 1.5 + rotation) * 0.08;
  });

  return (
    <mesh ref={meshRef} position={position} rotation={[-Math.PI / 2, 0, rotation]}>
      <ringGeometry args={[0.8, 1.0, 32]} />
      <meshBasicMaterial
        color="#8833ff"
        transparent
        opacity={0.15}
        side={THREE.DoubleSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export function MysticPillars() {
  const corners: [number, number, number][] = [
    [-6, 0, -6],
    [6, 0, -6],
    [-6, 0, 6],
    [6, 0, 6],
  ];

  return (
    <>
      {corners.map((pos, i) => (
        <MysticPillar key={i} position={pos} index={i} />
      ))}
    </>
  );
}

function MysticPillar({ position, index }: { position: [number, number, number]; index: number }) {
  const glowRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const colors = ['#4422ff', '#ff2244', '#22ffaa', '#ffaa22'];

  useFrame((state) => {
    const t = state.clock.elapsedTime + index * Math.PI * 0.5;
    if (glowRef.current) {
      glowRef.current.scale.setScalar(1 + Math.sin(t * 1.2) * 0.1);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 1.0 + Math.sin(t * 1.5) * 0.4;
    }
  });

  return (
    <group position={position}>
      {/* Pillar */}
      <mesh castShadow position={[0, 2, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 4, 12]} />
        <meshStandardMaterial
          color="#1a0830"
          roughness={0.4}
          metalness={0.6}
          emissive={colors[index]}
          emissiveIntensity={0.2}
        />
      </mesh>
      {/* Glowing orb atop */}
      <mesh ref={glowRef} position={[0, 4.2, 0]}>
        <sphereGeometry args={[0.2, 12, 8]} />
        <meshBasicMaterial color={colors[index]} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <sphereGeometry args={[0.45, 10, 8]} />
        <meshBasicMaterial
          color={colors[index]}
          transparent
          opacity={0.15}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <pointLight ref={lightRef} position={[0, 4.2, 0]} color={colors[index]} intensity={1.0} distance={8} decay={2} />
    </group>
  );
}
