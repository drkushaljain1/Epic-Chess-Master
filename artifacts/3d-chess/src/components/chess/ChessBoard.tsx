import { useRef, useMemo, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useChessStore } from '@/game/store';
import { ChessPiece } from './ChessPiece';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function toWorldPos(row: number, col: number): [number, number, number] {
  return [col - 3.5, 0, row - 3.5];
}

interface SquareProps {
  row: number;
  col: number;
}

function Square({ row, col }: SquareProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { gameState, hoveredSquare, selectSquare, hoverSquare, clearHover } = useChessStore();
  const { selectedSquare, validMoves, lastMove, board } = gameState;

  const isLight = (row + col) % 2 === 0;
  const isSelected = selectedSquare?.row === row && selectedSquare?.col === col;
  const isValidMove = validMoves.some(m => m.row === row && m.col === col);
  const isHovered = hoveredSquare?.row === row && hoveredSquare?.col === col;
  const isLastMoveSquare = lastMove && (
    (lastMove.from.row === row && lastMove.from.col === col) ||
    (lastMove.to.row === row && lastMove.to.col === col)
  );
  const hasPiece = !!board[row][col].piece;

  const baseColor = isLight ? '#e8d5b0' : '#8b5e3c';
  let color = baseColor;

  if (isSelected) color = '#f5c842';
  else if (isLastMoveSquare) color = isLight ? '#c9e070' : '#8aad3c';
  else if (isValidMove && hasPiece) color = '#ff6666';
  else if (isValidMove) color = '#ffdd88';
  else if (isHovered) color = isLight ? '#f0e0c8' : '#a07050';

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    if (isSelected || isValidMove) {
      (meshRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        0.1 + Math.sin(t * 3) * 0.05;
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
        <boxGeometry args={[1, 0.12, 1]} />
        <meshStandardMaterial
          color={color}
          roughness={0.4}
          metalness={0.1}
          emissive={isSelected ? '#f5c842' : isValidMove ? '#ffaa22' : '#000000'}
          emissiveIntensity={isSelected ? 0.3 : isValidMove ? 0.1 : 0}
        />
      </mesh>

      {/* Valid move indicator dot */}
      {isValidMove && !hasPiece && (
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.04, 12]} />
          <meshStandardMaterial
            color="#ffdd44"
            emissive="#ffaa00"
            emissiveIntensity={0.6}
            transparent
            opacity={0.85}
          />
        </mesh>
      )}

      {/* Capture ring */}
      {isValidMove && hasPiece && (
        <mesh position={[0, 0.07, 0]}>
          <torusGeometry args={[0.4, 0.06, 8, 16]} />
          <meshStandardMaterial
            color="#ff4444"
            emissive="#ff0000"
            emissiveIntensity={0.7}
            transparent
            opacity={0.9}
          />
        </mesh>
      )}
    </group>
  );
}

function BoardFrame() {
  return (
    <group>
      {/* Board frame */}
      <mesh receiveShadow castShadow position={[0, -0.12, 0]}>
        <boxGeometry args={[9.2, 0.22, 9.2]} />
        <meshStandardMaterial color="#4a2c10" roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Border shine */}
      <mesh position={[0, -0.04, 0]}>
        <boxGeometry args={[9.1, 0.02, 9.1]} />
        <meshStandardMaterial color="#7a4c20" roughness={0.3} metalness={0.5} emissive="#3a1a05" emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
}

function CoordLabels() {
  const { showCoords } = useChessStore();
  if (!showCoords) return null;

  return (
    <group>
      {FILES.map((file, col) => (
        <Text
          key={`file-${col}`}
          position={[col - 3.5, 0.1, 4.2]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.22}
          color="#c9a878"
          anchorX="center"
          anchorY="middle"
        >
          {file}
        </Text>
      ))}
      {RANKS.map((rank, row) => (
        <Text
          key={`rank-${row}`}
          position={[-4.2, 0.1, row - 3.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.22}
          color="#c9a878"
          anchorX="center"
          anchorY="middle"
        >
          {rank}
        </Text>
      ))}
    </group>
  );
}

export function ChessBoard() {
  const { gameState } = useChessStore();
  const { board, selectedSquare, lastMove } = gameState;

  const squares = useMemo(() => {
    const result = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        result.push({ row, col });
      }
    }
    return result;
  }, []);

  const pieces = useMemo(() => {
    const result = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const piece = board[row][col].piece;
        if (piece) {
          result.push({ piece, row, col });
        }
      }
    }
    return result;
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
        const isLastMove = !!(lastMove && (
          (lastMove.to.row === row && lastMove.to.col === col)
        ));

        return (
          <ChessPiece
            key={piece.id}
            type={piece.type}
            color={piece.color}
            position={[x, 0.06, z]}
            isSelected={isSelected}
            isLastMove={isLastMove}
          />
        );
      })}
    </group>
  );
}
