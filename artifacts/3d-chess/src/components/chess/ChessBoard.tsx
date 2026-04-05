import { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useChessStore } from '@/game/store';
import { ChessPiece } from './ChessPiece';
import { findKing } from '@/game/chess-logic';
import { CaptureEffect, CaptureFlash } from './ParticleEffects';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function toWorldPos(row: number, col: number): [number, number, number] {
  return [col - 3.5, 0, row - 3.5];
}

interface SquareProps {
  row: number;
  col: number;
}

const LIGHT_SQUARE = new THREE.Color('#d4b896');
const DARK_SQUARE  = new THREE.Color('#7a4a28');
const SELECT_COLOR = new THREE.Color('#f0c030');
const LAST_MOVE_LIGHT = new THREE.Color('#bdd460');
const LAST_MOVE_DARK  = new THREE.Color('#7a9c28');
const CAPTURE_COLOR   = new THREE.Color('#e03333');
const VALID_LIGHT     = new THREE.Color('#f5d060');
const VALID_DARK      = new THREE.Color('#c09820');
const HOVER_LIGHT     = new THREE.Color('#e8cca8');
const HOVER_DARK      = new THREE.Color('#9a6040');
const CHECK_COLOR     = new THREE.Color('#ff2244');

function Square({ row, col }: SquareProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { gameState, hoveredSquare, selectSquare, hoverSquare, clearHover } = useChessStore();
  const { selectedSquare, validMoves, lastMove, board, gameStatus, currentTurn } = gameState;

  const isLight      = (row + col) % 2 === 0;
  const isSelected   = selectedSquare?.row === row && selectedSquare?.col === col;
  const isValidMove  = validMoves.some(m => m.row === row && m.col === col);
  const isHovered    = hoveredSquare?.row === row && hoveredSquare?.col === col;
  const isLastMoveFrom = lastMove && lastMove.from.row === row && lastMove.from.col === col;
  const isLastMoveTo   = lastMove && lastMove.to.row === row && lastMove.to.col === col;
  const hasPiece     = !!board[row][col].piece;

  const kingPos = (gameStatus === 'check' || gameStatus === 'checkmate')
    ? findKing(board, currentTurn)
    : null;
  const isKingCheck = kingPos?.row === row && kingPos?.col === col;

  let color = isLight ? LIGHT_SQUARE : DARK_SQUARE;
  if (isKingCheck) color = CHECK_COLOR;
  else if (isSelected) color = SELECT_COLOR;
  else if (isLastMoveTo || isLastMoveFrom) color = isLight ? LAST_MOVE_LIGHT : LAST_MOVE_DARK;
  else if (isValidMove && hasPiece) color = CAPTURE_COLOR;
  else if (isValidMove) color = isLight ? VALID_LIGHT : VALID_DARK;
  else if (isHovered) color = isLight ? HOVER_LIGHT : HOVER_DARK;

  useFrame((state) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshStandardMaterial;
    const t = state.clock.elapsedTime;
    if (isSelected || isKingCheck) {
      mat.emissiveIntensity = 0.12 + Math.sin(t * 4) * 0.06;
    } else if (isValidMove) {
      mat.emissiveIntensity = 0.06 + Math.sin(t * 3) * 0.03;
    }
  });

  const [x, , z] = toWorldPos(row, col);

  return (
    <group position={[x, 0, z]}>
      <mesh
        ref={meshRef}
        receiveShadow
        onClick={(e) => { e.stopPropagation(); selectSquare(row, col); }}
        onPointerOver={(e) => { e.stopPropagation(); hoverSquare(row, col); }}
        onPointerOut={() => clearHover()}
      >
        <boxGeometry args={[0.96, 0.14, 0.96]} />
        <meshPhysicalMaterial
          color={color}
          roughness={0.15}
          metalness={0.25}
          clearcoat={0.6}
          clearcoatRoughness={0.15}
          reflectivity={0.8}
          emissive={isSelected ? '#f0c030' : isKingCheck ? '#ff2244' : isValidMove ? '#ffaa22' : '#000000'}
          emissiveIntensity={isSelected ? 0.15 : isKingCheck ? 0.25 : isValidMove ? 0.06 : 0}
        />
      </mesh>

      <mesh receiveShadow position={[0, -0.02, 0]}>
        <boxGeometry args={[1, 0.10, 1]} />
        <meshStandardMaterial color="#1a0a04" roughness={0.5} metalness={0.4} />
      </mesh>

      {isValidMove && !hasPiece && (
        <mesh position={[0, 0.09, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.03, 16]} />
          <meshStandardMaterial color="#ffdd44" emissive="#ffaa00" emissiveIntensity={0.8} transparent opacity={0.9} />
        </mesh>
      )}

      {isValidMove && hasPiece && (
        <mesh position={[0, 0.08, 0]}>
          <torusGeometry args={[0.41, 0.055, 8, 20]} />
          <meshStandardMaterial color="#ff3344" emissive="#ff0000" emissiveIntensity={0.8} transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}

function BoardFrame() {
  const edgeRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!edgeRef.current) return;
    const mat = edgeRef.current.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = 0.25 + Math.sin(state.clock.elapsedTime * 0.8) * 0.08;
  });

  return (
    <>
      <mesh receiveShadow castShadow position={[0, -0.14, 0]}>
        <boxGeometry args={[9.6, 0.26, 9.6]} />
        <meshStandardMaterial color="#3a1e08" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh ref={edgeRef} position={[0, -0.02, 0]}>
        <boxGeometry args={[9.4, 0.04, 9.4]} />
        <meshStandardMaterial color="#6a3418" roughness={0.25} metalness={0.6} emissive="#2a0e02" emissiveIntensity={0.3} />
      </mesh>

      {[[-4.55, 0], [4.55, 0], [0, -4.55], [0, 4.55]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.02, z]} castShadow>
          <boxGeometry args={[i < 2 ? 0.3 : 9.6, 0.18, i < 2 ? 9.6 : 0.3]} />
          <meshStandardMaterial
            color="#2a0f04"
            roughness={0.3}
            metalness={0.7}
            emissive="#331100"
            emissiveIntensity={0.15}
          />
        </mesh>
      ))}

      {[[-4.55, -4.55], [4.55, -4.55], [-4.55, 4.55], [4.55, 4.55]].map(([x, z], i) => (
        <mesh key={`corner-${i}`} position={[x, 0.06, z]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, 0.28, 12]} />
          <meshStandardMaterial
            color="#1a0806"
            roughness={0.25}
            metalness={0.8}
            emissive="#551100"
            emissiveIntensity={0.2}
          />
        </mesh>
      ))}
    </>
  );
}

function CoordLabels() {
  const { showCoords } = useChessStore();
  if (!showCoords) return null;

  return (
    <group>
      {FILES.map((file, col) => (
        <Text
          key={`f-${col}`}
          position={[col - 3.5, 0.12, 4.35]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.2}
          color="#c9a56a"
          anchorX="center"
          anchorY="middle"
          font={undefined}
        >
          {file}
        </Text>
      ))}
      {RANKS.map((rank, row) => (
        <Text
          key={`r-${row}`}
          position={[-4.35, 0.12, row - 3.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.2}
          color="#c9a56a"
          anchorX="center"
          anchorY="middle"
          font={undefined}
        >
          {rank}
        </Text>
      ))}
    </group>
  );
}

export function ChessBoard() {
  const { gameState, lastCapturePos, captureVersion } = useChessStore();
  const { board, selectedSquare, lastMove } = gameState;
  const [captureEffects, setCaptureEffects] = useState<{ id: number; pos: [number, number, number]; color: string }[]>([]);
  const effectIdRef = useRef(0);
  const prevCaptureVersion = useRef(0);

  useEffect(() => {
    if (captureVersion > prevCaptureVersion.current && lastCapturePos) {
      prevCaptureVersion.current = captureVersion;
      const capColor = gameState.currentTurn === 'white' ? '#ff4466' : '#ffaa22';
      const id = ++effectIdRef.current;
      setCaptureEffects(prev => [...prev, { id, pos: lastCapturePos, color: capColor }]);
    }
  }, [captureVersion, lastCapturePos, gameState.currentTurn]);

  const removeCaptureEffect = useCallback((id: number) => {
    setCaptureEffects(prev => prev.filter(e => e.id !== id));
  }, []);

  const squares = useMemo(() => {
    const r = [];
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 8; col++)
        r.push({ row, col });
    return r;
  }, []);

  const pieces = useMemo(() => {
    const r = [];
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col].piece;
        if (piece) r.push({ piece, row, col });
      }
    return r;
  }, [board]);

  return (
    <group>
      <BoardFrame />
      <CoordLabels />

      {squares.map(({ row, col }) => (
        <Square key={`${row}-${col}`} row={row} col={col} />
      ))}

      {pieces.map(({ piece, row, col }) => {
        const [x, , z] = toWorldPos(row, col);
        const isSelected = selectedSquare?.row === row && selectedSquare?.col === col;
        const isLastMove = !!(lastMove && lastMove.to.row === row && lastMove.to.col === col);
        return (
          <ChessPiece
            key={piece.id}
            pieceId={piece.id}
            type={piece.type}
            color={piece.color}
            position={[x, 0.07, z]}
            isSelected={isSelected}
            isLastMove={isLastMove}
          />
        );
      })}

      {captureEffects.map(({ id, pos, color }) => (
        <group key={id}>
          <CaptureEffect position={pos} color={color} onComplete={() => removeCaptureEffect(id)} />
          <CaptureFlash position={pos} color={color} />
        </group>
      ))}
    </group>
  );
}
