import { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PieceType, Color } from '@/game/chess-logic';
import { useChessStore } from '@/game/store';

interface ChessPieceProps {
  type: PieceType;
  color: Color;
  position: [number, number, number];
  isSelected: boolean;
  isLastMove: boolean;
  pieceId: string;
  scale?: number;
}

function PawnMesh({ isWhite, isSelected, emissiveColor }: { isWhite: boolean; isSelected: boolean; emissiveColor: string }) {
  const mat = <meshStandardMaterial color={isWhite ? '#f0e6d3' : '#1a0f2e'} emissive={isSelected ? '#ffaa00' : emissiveColor} emissiveIntensity={isSelected ? 0.7 : 0.18} roughness={isWhite ? 0.22 : 0.28} metalness={isWhite ? 0.65 : 0.75} />;
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.04, 0]}><cylinderGeometry args={[0.32, 0.38, 0.08, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.13, 0]}><cylinderGeometry args={[0.22, 0.30, 0.18, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.31, 0]}><cylinderGeometry args={[0.12, 0.20, 0.12, 16]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.52, 0]}><sphereGeometry args={[0.19, 18, 12]} />{mat}</mesh>
    </group>
  );
}

function RookMesh({ isWhite, isSelected, emissiveColor }: { isWhite: boolean; isSelected: boolean; emissiveColor: string }) {
  const mat = <meshStandardMaterial color={isWhite ? '#f0e6d3' : '#1a0f2e'} emissive={isSelected ? '#ffaa00' : emissiveColor} emissiveIntensity={isSelected ? 0.7 : 0.18} roughness={isWhite ? 0.22 : 0.28} metalness={isWhite ? 0.65 : 0.75} />;
  const battlements = [0, 1, 2, 3].map(i => {
    const a = (i / 4) * Math.PI * 2;
    return (
      <mesh key={i} castShadow receiveShadow position={[Math.cos(a) * 0.22, 0.63, Math.sin(a) * 0.22]}>
        <boxGeometry args={[0.10, 0.14, 0.10]} />{mat}
      </mesh>
    );
  });
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.04, 0]}><cylinderGeometry args={[0.34, 0.40, 0.08, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.25, 0]}><cylinderGeometry args={[0.26, 0.32, 0.42, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.51, 0]}><cylinderGeometry args={[0.30, 0.26, 0.10, 20]} />{mat}</mesh>
      {battlements}
    </group>
  );
}

function KnightMesh({ isWhite, isSelected, emissiveColor }: { isWhite: boolean; isSelected: boolean; emissiveColor: string }) {
  const mat = <meshStandardMaterial color={isWhite ? '#f0e6d3' : '#1a0f2e'} emissive={isSelected ? '#ffaa00' : emissiveColor} emissiveIntensity={isSelected ? 0.7 : 0.18} roughness={isWhite ? 0.22 : 0.28} metalness={isWhite ? 0.65 : 0.75} />;
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.04, 0]}><cylinderGeometry args={[0.34, 0.40, 0.08, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.23, 0]}><cylinderGeometry args={[0.24, 0.32, 0.38, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.54, 0.05]}><boxGeometry args={[0.22, 0.30, 0.36]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.44, 0.24]}><boxGeometry args={[0.16, 0.16, 0.18]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0.07, 0.72, 0]}><coneGeometry args={[0.06, 0.12, 8]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[-0.07, 0.72, 0]}><coneGeometry args={[0.06, 0.12, 8]} />{mat}</mesh>
    </group>
  );
}

function BishopMesh({ isWhite, isSelected, emissiveColor }: { isWhite: boolean; isSelected: boolean; emissiveColor: string }) {
  const mat = <meshStandardMaterial color={isWhite ? '#f0e6d3' : '#1a0f2e'} emissive={isSelected ? '#ffaa00' : emissiveColor} emissiveIntensity={isSelected ? 0.7 : 0.18} roughness={isWhite ? 0.22 : 0.28} metalness={isWhite ? 0.65 : 0.75} />;
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.04, 0]}><cylinderGeometry args={[0.34, 0.40, 0.08, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.24, 0]}><cylinderGeometry args={[0.20, 0.30, 0.40, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.50, 0]}><sphereGeometry args={[0.16, 14, 10]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.66, 0]}><cylinderGeometry args={[0.08, 0.14, 0.22, 14]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.82, 0]}><sphereGeometry args={[0.09, 10, 8]} />{mat}</mesh>
    </group>
  );
}

function QueenMesh({ isWhite, isSelected, emissiveColor }: { isWhite: boolean; isSelected: boolean; emissiveColor: string }) {
  const mat = <meshStandardMaterial color={isWhite ? '#f0e6d3' : '#1a0f2e'} emissive={isSelected ? '#ffaa00' : emissiveColor} emissiveIntensity={isSelected ? 0.7 : 0.18} roughness={isWhite ? 0.22 : 0.28} metalness={isWhite ? 0.65 : 0.75} />;
  const spikes = [0, 1, 2, 3, 4].map(i => {
    const a = (i / 5) * Math.PI * 2;
    return (
      <mesh key={i} castShadow receiveShadow position={[Math.cos(a) * 0.22, 0.84, Math.sin(a) * 0.22]}>
        <coneGeometry args={[0.05, 0.18, 8]} />{mat}
      </mesh>
    );
  });
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.04, 0]}><cylinderGeometry args={[0.36, 0.42, 0.08, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.27, 0]}><cylinderGeometry args={[0.24, 0.34, 0.46, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.56, 0]}><cylinderGeometry args={[0.16, 0.22, 0.12, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.68, 0]}><cylinderGeometry args={[0.26, 0.16, 0.12, 20]} />{mat}</mesh>
      {spikes}
      <mesh castShadow receiveShadow position={[0, 0.84, 0]}><sphereGeometry args={[0.09, 12, 8]} />{mat}</mesh>
    </group>
  );
}

function KingMesh({ isWhite, isSelected, emissiveColor }: { isWhite: boolean; isSelected: boolean; emissiveColor: string }) {
  const mat = <meshStandardMaterial color={isWhite ? '#f0e6d3' : '#1a0f2e'} emissive={isSelected ? '#ffaa00' : emissiveColor} emissiveIntensity={isSelected ? 0.7 : 0.18} roughness={isWhite ? 0.22 : 0.28} metalness={isWhite ? 0.65 : 0.75} />;
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.04, 0]}><cylinderGeometry args={[0.36, 0.42, 0.08, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.27, 0]}><cylinderGeometry args={[0.24, 0.34, 0.46, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.56, 0]}><cylinderGeometry args={[0.16, 0.22, 0.12, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.69, 0]}><cylinderGeometry args={[0.26, 0.16, 0.14, 20]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.92, 0]}><boxGeometry args={[0.08, 0.30, 0.08]} />{mat}</mesh>
      <mesh castShadow receiveShadow position={[0, 0.97, 0]}><boxGeometry args={[0.24, 0.09, 0.09]} />{mat}</mesh>
    </group>
  );
}

function PieceMeshInner({ type, isWhite, isSelected, emissiveColor }: { type: PieceType; isWhite: boolean; isSelected: boolean; emissiveColor: string }) {
  switch (type) {
    case 'pawn':   return <PawnMesh isWhite={isWhite} isSelected={isSelected} emissiveColor={emissiveColor} />;
    case 'rook':   return <RookMesh isWhite={isWhite} isSelected={isSelected} emissiveColor={emissiveColor} />;
    case 'knight': return <KnightMesh isWhite={isWhite} isSelected={isSelected} emissiveColor={emissiveColor} />;
    case 'bishop': return <BishopMesh isWhite={isWhite} isSelected={isSelected} emissiveColor={emissiveColor} />;
    case 'queen':  return <QueenMesh isWhite={isWhite} isSelected={isSelected} emissiveColor={emissiveColor} />;
    case 'king':   return <KingMesh isWhite={isWhite} isSelected={isSelected} emissiveColor={emissiveColor} />;
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function ChessPiece({ type, color, position, isSelected, isLastMove, pieceId, scale = 1 }: ChessPieceProps) {
  const groupRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const prevPos = useRef<[number, number, number]>(position);
  const animating = useRef(false);
  const animStart = useRef(0);
  const animFrom = useRef<[number, number, number]>(position);

  const { moveAnimation, clearAnimation } = useChessStore();

  const isWhite = color === 'white';
  const emissiveColor = isWhite ? '#a07040' : '#6020a0';
  const glowColor = isSelected ? '#ffdd44' : isLastMove ? '#44aaff' : isWhite ? '#ffe0a0' : '#8833ff';

  useEffect(() => {
    if (moveAnimation && moveAnimation.pieceId === pieceId) {
      animFrom.current = moveAnimation.from;
      animStart.current = performance.now();
      animating.current = true;
    }
  }, [moveAnimation, pieceId]);

  useEffect(() => {
    const dx = Math.abs(position[0] - prevPos.current[0]);
    const dz = Math.abs(position[2] - prevPos.current[2]);
    if (dx > 0.01 || dz > 0.01) {
      if (!animating.current) {
        animFrom.current = prevPos.current;
        animStart.current = performance.now();
        animating.current = true;
      }
    }
    prevPos.current = position;
  }, [position]);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const now = performance.now();

    if (animating.current) {
      const elapsed = (now - animStart.current) / 350;
      const progress = Math.min(1, elapsed);
      const ease = easeOutCubic(progress);

      const fx = animFrom.current[0];
      const fz = animFrom.current[2];
      const tx = position[0];
      const tz = position[2];

      groupRef.current.position.x = fx + (tx - fx) * ease;
      groupRef.current.position.z = fz + (tz - fz) * ease;

      const arcHeight = 0.6 * Math.sin(progress * Math.PI);
      groupRef.current.position.y = position[1] + arcHeight;

      if (progress >= 1) {
        animating.current = false;
        groupRef.current.position.set(position[0], position[1], position[2]);
        if (moveAnimation && moveAnimation.pieceId === pieceId) {
          clearAnimation();
        }
      }
    } else if (isSelected) {
      groupRef.current.position.x = position[0];
      groupRef.current.position.z = position[2];
      groupRef.current.position.y = position[1] + Math.sin(t * 3) * 0.1 + 0.18;
      groupRef.current.rotation.y = t * 1.8;
    } else {
      groupRef.current.position.x = position[0];
      groupRef.current.position.z = position[2];
      groupRef.current.position.y = position[1] + Math.sin(t * 1.8 + position[0] * 0.7) * 0.012;
      groupRef.current.rotation.y = color === 'black' ? Math.PI : 0;
    }

    if (glowRef.current) {
      const s = 1 + Math.sin(t * 3) * 0.06;
      glowRef.current.scale.setScalar(s);
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity =
        isSelected ? 0.28 + Math.sin(t * 4) * 0.1 : isLastMove ? 0.12 : 0.06;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={[scale, scale, scale]}>
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.58, 12, 8]} />
        <meshBasicMaterial color={glowColor} transparent opacity={0.06} side={THREE.BackSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>

      <PieceMeshInner type={type} isWhite={isWhite} isSelected={isSelected} emissiveColor={emissiveColor} />

      {isSelected && (
        <pointLight color={glowColor} intensity={2.5} distance={2.5} decay={2} position={[0, 0.5, 0]} />
      )}

      {isLastMove && !isSelected && (
        <pointLight color={glowColor} intensity={0.6} distance={1.5} decay={2} position={[0, 0.3, 0]} />
      )}
    </group>
  );
}
