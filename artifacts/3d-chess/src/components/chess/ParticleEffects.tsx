import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface CaptureEffectProps {
  position: [number, number, number];
  color: string;
  onComplete: () => void;
}

export function CaptureEffect({ position, color, onComplete }: CaptureEffectProps) {
  const particlesRef = useRef<THREE.Points>(null);
  const particles = useMemo(() => {
    const count = 60;
    const positions = new Float32Array(count * 3);
    const velocities: THREE.Vector3[] = [];
    const lifetimes: number[] = [];
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 2;
      velocities.push(new THREE.Vector3(
        Math.cos(angle) * speed,
        1 + Math.random() * 3,
        Math.sin(angle) * speed
      ));
      lifetimes.push(1.0);
      positions[i * 3] = position[0];
      positions[i * 3 + 1] = position[1];
      positions[i * 3 + 2] = position[2];
      sizes[i] = 0.06 + Math.random() * 0.08;
    }

    return { positions, velocities, lifetimes, sizes, count };
  }, [position]);

  const positionAttr = useMemo(() => new THREE.BufferAttribute(particles.positions.slice(), 3), []);
  const sizeAttr = useMemo(() => new THREE.BufferAttribute(particles.sizes.slice(), 1), []);

  const startTime = useRef(Date.now());

  useFrame((_, delta) => {
    if (!particlesRef.current) return;
    const elapsed = (Date.now() - startTime.current) / 1000;
    if (elapsed > 1.5) { onComplete(); return; }

    for (let i = 0; i < particles.count; i++) {
      particles.lifetimes[i] -= delta * 0.7;
      const v = particles.velocities[i];
      particles.positions[i * 3] += v.x * delta;
      particles.positions[i * 3 + 1] += v.y * delta - 4 * delta * delta;
      particles.positions[i * 3 + 2] += v.z * delta;
      v.y -= 8 * delta;
    }

    positionAttr.array.set(particles.positions);
    positionAttr.needsUpdate = true;
    particlesRef.current.geometry.attributes.position = positionAttr;
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[particles.positions, 3]} />
        <bufferAttribute attach="attributes-size" args={[particles.sizes, 1]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.08}
        color={color}
        transparent
        opacity={0.9}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function CaptureFlash({ position, color }: { position: [number, number, number]; color: string }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const startTime = useRef(performance.now());

  useFrame(() => {
    const elapsed = (performance.now() - startTime.current) / 1000;
    const fade = Math.max(0, 1 - elapsed / 0.5);

    if (meshRef.current) {
      meshRef.current.scale.setScalar(1 + elapsed * 3);
      (meshRef.current.material as THREE.MeshBasicMaterial).opacity = fade * 0.5;
    }
    if (lightRef.current) {
      lightRef.current.intensity = fade * 6;
    }
  });

  return (
    <group position={position}>
      <mesh ref={meshRef} position={[0, 0.2, 0]}>
        <sphereGeometry args={[0.3, 12, 8]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <pointLight ref={lightRef} color={color} intensity={6} distance={3} decay={2} position={[0, 0.3, 0]} />
    </group>
  );
}

export function AmbientParticles() {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, velocities } = useMemo(() => {
    const count = 200;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = Math.random() * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
      velocities[i * 3] = (Math.random() - 0.5) * 0.3;
      velocities[i * 3 + 1] = 0.05 + Math.random() * 0.15;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }

    return { positions, velocities, count };
  }, []);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const pos = pointsRef.current.geometry.attributes.position.array as Float32Array;
    const count = pos.length / 3;

    for (let i = 0; i < count; i++) {
      pos[i * 3] += velocities[i * 3] * delta;
      pos[i * 3 + 1] += velocities[i * 3 + 1] * delta;
      pos[i * 3 + 2] += velocities[i * 3 + 2] * delta;

      if (pos[i * 3 + 1] > 10) {
        pos[i * 3 + 1] = 0;
        pos[i * 3] = (Math.random() - 0.5) * 18;
        pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
      }
    }

    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.04}
        color="#8844ff"
        transparent
        opacity={0.4}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function BoardGlow() {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    (meshRef.current.material as THREE.MeshBasicMaterial).opacity = 0.08 + Math.sin(t * 0.5) * 0.02;
  });

  return (
    <mesh ref={meshRef} position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[10, 10]} />
      <meshBasicMaterial
        color="#7722ff"
        transparent
        opacity={0.08}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

export function CheckIndicator({ position }: { position: [number, number, number] }) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ringRef.current) return;
    const t = state.clock.elapsedTime;
    ringRef.current.scale.setScalar(1 + Math.sin(t * 4) * 0.15);
    (ringRef.current.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 4) * 0.2;
  });

  return (
    <group position={position}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.48, 0.06, 8, 24]} />
        <meshBasicMaterial
          color="#ff2244"
          transparent
          opacity={0.7}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <pointLight color="#ff2244" intensity={2} distance={2} decay={2} />
    </group>
  );
}
