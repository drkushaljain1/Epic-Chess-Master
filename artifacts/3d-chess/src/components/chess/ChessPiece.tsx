import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PieceType, Color } from '@/game/chess-logic';

interface ChessPieceProps {
  type: PieceType;
  color: Color;
  position: [number, number, number];
  isSelected: boolean;
  isLastMove: boolean;
  scale?: number;
}

// Procedurally generated chess piece geometry
function createPawnGeometry(): THREE.BufferGeometry[] {
  const geoms: THREE.BufferGeometry[] = [];
  // Base
  geoms.push(new THREE.CylinderGeometry(0.32, 0.38, 0.08, 16));
  // Lower body
  const lower = new THREE.CylinderGeometry(0.22, 0.30, 0.18, 16);
  lower.translate(0, 0.13, 0);
  geoms.push(lower);
  // Neck
  const neck = new THREE.CylinderGeometry(0.12, 0.20, 0.12, 16);
  neck.translate(0, 0.31, 0);
  geoms.push(neck);
  // Head
  const head = new THREE.SphereGeometry(0.19, 16, 12);
  head.translate(0, 0.52, 0);
  geoms.push(head);
  return geoms;
}

function createRookGeometry(): THREE.BufferGeometry[] {
  const geoms: THREE.BufferGeometry[] = [];
  geoms.push(new THREE.CylinderGeometry(0.34, 0.40, 0.08, 16));
  const body = new THREE.CylinderGeometry(0.26, 0.32, 0.42, 16);
  body.translate(0, 0.25, 0);
  geoms.push(body);
  const top = new THREE.CylinderGeometry(0.30, 0.26, 0.10, 16);
  top.translate(0, 0.51, 0);
  geoms.push(top);
  // Battlements
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const battlement = new THREE.BoxGeometry(0.10, 0.14, 0.10);
    battlement.translate(Math.cos(angle) * 0.22, 0.63, Math.sin(angle) * 0.22);
    geoms.push(battlement);
  }
  return geoms;
}

function createKnightGeometry(): THREE.BufferGeometry[] {
  const geoms: THREE.BufferGeometry[] = [];
  geoms.push(new THREE.CylinderGeometry(0.34, 0.40, 0.08, 16));
  const body = new THREE.CylinderGeometry(0.24, 0.32, 0.38, 16);
  body.translate(0, 0.23, 0);
  geoms.push(body);
  // Horse head (simplified)
  const headBase = new THREE.BoxGeometry(0.22, 0.30, 0.36);
  headBase.translate(0, 0.54, 0.05);
  geoms.push(headBase);
  const snout = new THREE.BoxGeometry(0.16, 0.16, 0.18);
  snout.translate(0, 0.44, 0.24);
  geoms.push(snout);
  const ear = new THREE.ConeGeometry(0.06, 0.12, 8);
  ear.translate(0.07, 0.72, 0);
  geoms.push(ear);
  return geoms;
}

function createBishopGeometry(): THREE.BufferGeometry[] {
  const geoms: THREE.BufferGeometry[] = [];
  geoms.push(new THREE.CylinderGeometry(0.34, 0.40, 0.08, 16));
  const body = new THREE.CylinderGeometry(0.20, 0.30, 0.40, 16);
  body.translate(0, 0.24, 0);
  geoms.push(body);
  const middle = new THREE.SphereGeometry(0.16, 12, 10);
  middle.translate(0, 0.50, 0);
  geoms.push(middle);
  const tall = new THREE.CylinderGeometry(0.08, 0.14, 0.22, 12);
  tall.translate(0, 0.66, 0);
  geoms.push(tall);
  const tip = new THREE.SphereGeometry(0.09, 10, 8);
  tip.translate(0, 0.81, 0);
  geoms.push(tip);
  return geoms;
}

function createQueenGeometry(): THREE.BufferGeometry[] {
  const geoms: THREE.BufferGeometry[] = [];
  geoms.push(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 16));
  const body = new THREE.CylinderGeometry(0.24, 0.34, 0.46, 16);
  body.translate(0, 0.27, 0);
  geoms.push(body);
  const waist = new THREE.CylinderGeometry(0.16, 0.22, 0.12, 16);
  waist.translate(0, 0.56, 0);
  geoms.push(waist);
  const crown = new THREE.CylinderGeometry(0.26, 0.16, 0.12, 16);
  crown.translate(0, 0.68, 0);
  geoms.push(crown);
  // Crown spikes
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const spike = new THREE.ConeGeometry(0.05, 0.16, 8);
    spike.translate(Math.cos(angle) * 0.22, 0.82, Math.sin(angle) * 0.22);
    geoms.push(spike);
  }
  const orb = new THREE.SphereGeometry(0.08, 10, 8);
  orb.translate(0, 0.82, 0);
  geoms.push(orb);
  return geoms;
}

function createKingGeometry(): THREE.BufferGeometry[] {
  const geoms: THREE.BufferGeometry[] = [];
  geoms.push(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 16));
  const body = new THREE.CylinderGeometry(0.24, 0.34, 0.46, 16);
  body.translate(0, 0.27, 0);
  geoms.push(body);
  const waist = new THREE.CylinderGeometry(0.16, 0.22, 0.12, 16);
  waist.translate(0, 0.56, 0);
  geoms.push(waist);
  const crown = new THREE.CylinderGeometry(0.26, 0.16, 0.14, 16);
  crown.translate(0, 0.69, 0);
  geoms.push(crown);
  // Cross
  const crossV = new THREE.BoxGeometry(0.08, 0.28, 0.08);
  crossV.translate(0, 0.90, 0);
  geoms.push(crossV);
  const crossH = new THREE.BoxGeometry(0.22, 0.08, 0.08);
  crossH.translate(0, 0.94, 0);
  geoms.push(crossH);
  return geoms;
}

function getGeometries(type: PieceType): THREE.BufferGeometry[] {
  switch (type) {
    case 'pawn': return createPawnGeometry();
    case 'rook': return createRookGeometry();
    case 'knight': return createKnightGeometry();
    case 'bishop': return createBishopGeometry();
    case 'queen': return createQueenGeometry();
    case 'king': return createKingGeometry();
  }
}

export function ChessPiece({ type, color, position, isSelected, isLastMove, scale = 1 }: ChessPieceProps) {
  const groupRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const geometries = useMemo(() => getGeometries(type), [type]);

  const isWhite = color === 'white';
  const baseColor = isWhite ? '#f0e6d3' : '#1a0f2e';
  const emissiveColor = isWhite ? '#a07040' : '#6020a0';
  const glowColor = isSelected ? '#ffdd44' : isLastMove ? '#44aaff' : isWhite ? '#ffffff' : '#8833ff';

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    if (isSelected) {
      groupRef.current.position.y = position[1] + Math.sin(t * 3) * 0.08 + 0.15;
      groupRef.current.rotation.y = t * 1.5;
    } else {
      groupRef.current.position.y = position[1] + Math.sin(t * 2 + position[0]) * 0.01;
      groupRef.current.rotation.y = 0;
    }

    if (glowRef.current) {
      const scale = 1 + Math.sin(t * 3) * 0.05;
      glowRef.current.scale.setScalar(scale);
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity =
        isSelected ? 0.25 + Math.sin(t * 4) * 0.1 : 0.08;
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      scale={[scale, scale, scale]}
    >
      {/* Glow sphere */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.52, 12, 8]} />
        <meshBasicMaterial color={glowColor} transparent opacity={0.08} side={THREE.BackSide} />
      </mesh>

      {/* Piece meshes */}
      {geometries.map((geo, i) => (
        <mesh key={i} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial
            color={baseColor}
            emissive={isSelected ? '#ffaa00' : emissiveColor}
            emissiveIntensity={isSelected ? 0.6 : 0.15}
            roughness={isWhite ? 0.25 : 0.3}
            metalness={isWhite ? 0.6 : 0.7}
            envMapIntensity={1.2}
          />
        </mesh>
      ))}

      {/* Point light for selected pieces */}
      {isSelected && (
        <pointLight color={glowColor} intensity={1.5} distance={2} decay={2} />
      )}
    </group>
  );
}
