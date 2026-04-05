import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function GameEnvironment() {
  return (
    <>
      <color attach="background" args={['#06030f']} />
      <fog attach="fog" args={['#06030f', 35, 130]} />

      {/* Base ambient — very low, keep the drama */}
      <ambientLight intensity={0.12} color="#1a2266" />

      {/* Main golden key light with shadows */}
      <directionalLight
        position={[8, 14, 7]}
        intensity={2.8}
        color="#ffe0a0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.001}
      />

      {/* Purple-blue rim from behind */}
      <directionalLight position={[-7, 9, -9]} intensity={1.4} color="#8833ff" />

      {/* Cyan fill — opposite side */}
      <directionalLight position={[6, 5, -7]} intensity={0.6} color="#22aacc" />

      {/* Blue underlight for the board */}
      <pointLight position={[0, -1.5, 0]} intensity={2.0} color="#1133bb" distance={14} decay={2} />

      {/* Overhead spotlight on the board */}
      <spotLight
        position={[0, 18, 0]}
        intensity={2.5}
        angle={Math.PI / 7}
        penumbra={0.6}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.002}
      />

      {/* Warm corner fillers */}
      <pointLight position={[-9, 7, -9]} intensity={1.2} color="#550077" distance={18} decay={2} />
      <pointLight position={[9, 7, 9]}  intensity={0.9} color="#774400" distance={18} decay={2} />
    </>
  );
}

export function StarField() {
  const starsRef = useRef<THREE.Points>(null);

  const positions = (() => {
    const count = 2500;
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 60 + Math.random() * 120;
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      pos[i * 3]   = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3+1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3+2] = r * Math.cos(phi);
      sizes[i] = 0.05 + Math.random() * 0.25;
    }
    return { pos, sizes };
  })();

  useFrame((state) => {
    if (starsRef.current) {
      starsRef.current.rotation.y = state.clock.elapsedTime * 0.004;
      starsRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.003) * 0.05;
    }
  });

  return (
    <points ref={starsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions.pos, 3]} />
        <bufferAttribute attach="attributes-size" args={[positions.sizes, 1]} />
      </bufferGeometry>
      <pointsMaterial size={0.18} color="#b0b8ff" sizeAttenuation transparent opacity={0.75} depthWrite={false} />
    </points>
  );
}

export function GroundPlane() {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    (meshRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.06 + Math.sin(t * 0.25) * 0.02;
  });

  return (
    <group>
      <mesh ref={meshRef} position={[0, -0.32, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial
          color="#080412"
          roughness={0.08}
          metalness={0.92}
          emissive="#1a0044"
          emissiveIntensity={0.06}
        />
      </mesh>

      {/* Rune circles */}
      {[0, 1, 2, 3, 4, 5].map(i => (
        <RuneRing key={i} index={i} />
      ))}
    </group>
  );
}

function RuneRing({ index }: { index: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const radius = 6 + (index % 3) * 2;
  const angle  = (index / 6) * Math.PI * 2;
  const colors = ['#7722ff','#ff2266','#22ffcc','#ffaa22','#2266ff','#ff66aa'];
  const col = colors[index];

  useFrame((s) => {
    if (!ref.current) return;
    const t = s.clock.elapsedTime;
    ref.current.rotation.z = t * (0.1 + index * 0.03) * (index % 2 === 0 ? 1 : -1);
    (ref.current.material as THREE.MeshBasicMaterial).opacity = 0.10 + Math.sin(t * 1.2 + index) * 0.05;
  });

  return (
    <mesh
      ref={ref}
      position={[Math.cos(angle) * radius, -0.30, Math.sin(angle) * radius]}
      rotation={[-Math.PI / 2, 0, angle]}
    >
      <ringGeometry args={[0.7, 0.95, 40]} />
      <meshBasicMaterial color={col} transparent opacity={0.10} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

export function MysticPillars() {
  const positions: [number, number, number][] = [[-6.5, 0, -6.5],[6.5, 0, -6.5],[-6.5, 0, 6.5],[6.5, 0, 6.5]];
  return <>{positions.map((p, i) => <MysticPillar key={i} position={p} index={i} />)}</>;
}

function MysticPillar({ position, index }: { position: [number, number, number]; index: number }) {
  const glowRef  = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const colors   = ['#5533ff','#ff2255','#22ffbb','#ffbb22'];
  const col      = colors[index];

  useFrame((s) => {
    const t = s.clock.elapsedTime + index * Math.PI * 0.5;
    if (glowRef.current)  glowRef.current.scale.setScalar(1 + Math.sin(t * 1.1) * 0.12);
    if (lightRef.current) lightRef.current.intensity = 1.2 + Math.sin(t * 1.4) * 0.5;
  });

  return (
    <group position={position}>
      {/* Pillar shaft */}
      <mesh castShadow position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.13, 0.20, 4.4, 14]} />
        <meshStandardMaterial color="#1a0830" roughness={0.35} metalness={0.65} emissive={col} emissiveIntensity={0.18} />
      </mesh>
      {/* Base disk */}
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.45, 0.52, 0.10, 16]} />
        <meshStandardMaterial color="#0d0520" roughness={0.3} metalness={0.7} emissive={col} emissiveIntensity={0.15} />
      </mesh>
      {/* Orb */}
      <mesh ref={glowRef} position={[0, 4.6, 0]}>
        <sphereGeometry args={[0.22, 14, 10]} />
        <meshBasicMaterial color={col} />
      </mesh>
      {/* Outer glow */}
      <mesh position={[0, 4.6, 0]}>
        <sphereGeometry args={[0.55, 10, 8]} />
        <meshBasicMaterial color={col} transparent opacity={0.14} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 4.6, 0]} color={col} intensity={1.2} distance={10} decay={2} />
    </group>
  );
}
