import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function GameEnvironment() {
  return (
    <>
      <color attach="background" args={['#06030f']} />
      <fog attach="fog" args={['#06030f', 35, 130]} />

      <ambientLight intensity={0.12} color="#1a2266" />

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

      <directionalLight position={[-7, 9, -9]} intensity={1.4} color="#8833ff" />
      <directionalLight position={[6, 5, -7]} intensity={0.6} color="#22aacc" />
      <pointLight position={[0, -1.5, 0]} intensity={2.0} color="#1133bb" distance={14} decay={2} />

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

      <pointLight position={[-9, 7, -9]} intensity={1.2} color="#550077" distance={18} decay={2} />
      <pointLight position={[9, 7, 9]}  intensity={0.9} color="#774400" distance={18} decay={2} />
    </>
  );
}

export function StarField() {
  const starsRef = useRef<THREE.Points>(null);

  const { pos, sizes } = useMemo(() => {
    const count = 3500;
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
  }, []);

  useFrame((state) => {
    if (starsRef.current) {
      starsRef.current.rotation.y = state.clock.elapsedTime * 0.004;
      starsRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.003) * 0.05;
    }
  });

  return (
    <points ref={starsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-size" args={[sizes, 1]} />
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

const PILLAR_POSITIONS: [number, number, number][] = [
  [-6.5, 0, -6.5],
  [6.5, 0, -6.5],
  [-6.5, 0, 6.5],
  [6.5, 0, 6.5],
];
const PILLAR_COLORS = ['#5533ff','#ff2255','#22ffbb','#ffbb22'];

export function MysticPillars() {
  return (
    <>
      {PILLAR_POSITIONS.map((p, i) => <MysticPillar key={i} position={p} index={i} />)}
      <PillarConnectorBeams />
    </>
  );
}

function MysticPillar({ position, index }: { position: [number, number, number]; index: number }) {
  const glowRef  = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const col      = PILLAR_COLORS[index];

  useFrame((s) => {
    const t = s.clock.elapsedTime + index * Math.PI * 0.5;
    if (glowRef.current)  glowRef.current.scale.setScalar(1 + Math.sin(t * 1.1) * 0.12);
    if (lightRef.current) lightRef.current.intensity = 1.2 + Math.sin(t * 1.4) * 0.5;
  });

  return (
    <group position={position}>
      <mesh castShadow position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.13, 0.20, 4.4, 14]} />
        <meshStandardMaterial color="#1a0830" roughness={0.35} metalness={0.65} emissive={col} emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.45, 0.52, 0.10, 16]} />
        <meshStandardMaterial color="#0d0520" roughness={0.3} metalness={0.7} emissive={col} emissiveIntensity={0.15} />
      </mesh>
      <mesh ref={glowRef} position={[0, 4.6, 0]}>
        <sphereGeometry args={[0.22, 14, 10]} />
        <meshBasicMaterial color={col} />
      </mesh>
      <mesh position={[0, 4.6, 0]}>
        <sphereGeometry args={[0.55, 10, 8]} />
        <meshBasicMaterial color={col} transparent opacity={0.14} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 4.6, 0]} color={col} intensity={1.2} distance={10} decay={2} />

      <EnergyBeam color={col} pillarIndex={index} />
    </group>
  );
}

function EnergyBeam({ color, pillarIndex }: { color: string; pillarIndex: number }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((s) => {
    if (!ref.current) return;
    const t = s.clock.elapsedTime;
    const mat = ref.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.04 + Math.sin(t * 2 + pillarIndex * 1.5) * 0.025;
    ref.current.scale.x = 1 + Math.sin(t * 3 + pillarIndex) * 0.15;
    ref.current.scale.z = 1 + Math.cos(t * 3 + pillarIndex) * 0.15;
  });

  return (
    <mesh ref={ref} position={[0, 12, 0]}>
      <cylinderGeometry args={[0.02, 0.15, 20, 8]} />
      <meshBasicMaterial color={color} transparent opacity={0.05} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function PillarConnectorBeams() {
  const connections: [number, number][] = [[0,1],[1,3],[3,2],[2,0],[0,3],[1,2]];

  return (
    <>
      {connections.map(([a, b], i) => (
        <ConnectorBeam key={i} from={PILLAR_POSITIONS[a]} to={PILLAR_POSITIONS[b]} color={PILLAR_COLORS[a]} index={i} />
      ))}
    </>
  );
}

function ConnectorBeam({ from, to, color, index }: { from: [number, number, number]; to: [number, number, number]; color: string; index: number }) {
  const meshRef = useRef<THREE.Mesh>(null);

  const { midPoint, length, rotation } = useMemo(() => {
    const fx = from[0], fz = from[2], fy = 4.6;
    const tx = to[0], tz = to[2], ty = 4.6;
    const mx = (fx + tx) / 2, my = (fy + ty) / 2, mz = (fz + tz) / 2;
    const dx = tx - fx, dz = tz - fz;
    const len = Math.sqrt(dx * dx + dz * dz);
    const angle = Math.atan2(dz, dx);
    return {
      midPoint: [mx, my, mz] as [number, number, number],
      length: len,
      rotation: [0, 0, Math.PI / 2] as [number, number, number],
    };
  }, [from, to]);

  const yRot = useMemo(() => {
    const dx = to[0] - from[0], dz = to[2] - from[2];
    return -Math.atan2(dz, dx);
  }, [from, to]);

  useFrame((s) => {
    if (!meshRef.current) return;
    const t = s.clock.elapsedTime;
    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.03 + Math.sin(t * 1.5 + index * 0.8) * 0.02;
  });

  return (
    <mesh ref={meshRef} position={midPoint} rotation={[0, yRot, Math.PI / 2]}>
      <cylinderGeometry args={[0.015, 0.015, length, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.04} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  );
}

export function VolumetricShafts() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((s) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = s.clock.elapsedTime * 0.008;
  });

  return (
    <group ref={groupRef}>
      {[0, 1, 2].map(i => (
        <LightShaft key={i} index={i} />
      ))}
    </group>
  );
}

function LightShaft({ index }: { index: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const angle = (index / 3) * Math.PI * 2 + 0.3;
  const colors = ['#220055', '#441188', '#110044'];

  useFrame((s) => {
    if (!ref.current) return;
    const t = s.clock.elapsedTime;
    const mat = ref.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.015 + Math.sin(t * 0.4 + index * 2) * 0.008;
  });

  return (
    <mesh
      ref={ref}
      position={[Math.cos(angle) * 8, 15, Math.sin(angle) * 8]}
      rotation={[0, 0, 0.3 + index * 0.15]}
    >
      <coneGeometry args={[3, 30, 6, 1, true]} />
      <meshBasicMaterial
        color={colors[index]}
        transparent
        opacity={0.02}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

export function NebulaCloud() {
  const groupRef = useRef<THREE.Group>(null);

  const clouds = useMemo(() => {
    const items: { pos: [number, number, number]; scale: number; color: string; speed: number }[] = [];
    const colors = ['#220044', '#110033', '#330066', '#1a0044', '#0a0033'];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const r = 30 + Math.random() * 40;
      items.push({
        pos: [
          Math.cos(angle) * r,
          8 + Math.random() * 25,
          Math.sin(angle) * r
        ],
        scale: 8 + Math.random() * 15,
        color: colors[i % colors.length],
        speed: 0.05 + Math.random() * 0.08,
      });
    }
    return items;
  }, []);

  useFrame((s) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = s.clock.elapsedTime * 0.003;
    }
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c, i) => (
        <mesh key={i} position={c.pos}>
          <sphereGeometry args={[c.scale, 8, 6]} />
          <meshBasicMaterial
            color={c.color}
            transparent
            opacity={0.035}
            side={THREE.BackSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}
