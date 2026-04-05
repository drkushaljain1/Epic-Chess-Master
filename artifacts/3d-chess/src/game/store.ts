import { create } from 'zustand';
import {
  GameState,
  getInitialGameState,
  getValidMoves,
  applyMove,
  Color,
} from './chess-logic';

interface ChessStore {
  gameState: GameState;
  hoveredSquare: { row: number; col: number } | null;
  promotionPending: { from: { row: number; col: number }; to: { row: number; col: number } } | null;
  cameraAngle: number;
  showCoords: boolean;
  soundEnabled: boolean;

  selectSquare: (row: number, col: number) => void;
  hoverSquare: (row: number, col: number) => void;
  clearHover: () => void;
  resetGame: () => void;
  setCameraAngle: (angle: number) => void;
  toggleCoords: () => void;
  toggleSound: () => void;
}

export const useChessStore = create<ChessStore>((set, get) => ({
  gameState: getInitialGameState(),
  hoveredSquare: null,
  promotionPending: null,
  cameraAngle: 0,
  showCoords: true,
  soundEnabled: true,

  selectSquare: (row, col) => {
    const { gameState } = get();
    if (gameState.gameStatus === 'checkmate' || gameState.gameStatus === 'stalemate') return;

    const clickedPiece = gameState.board[row][col].piece;

    if (gameState.selectedSquare) {
      const { selectedSquare, validMoves } = gameState;
      const isValidTarget = validMoves.some(m => m.row === row && m.col === col);

      if (isValidTarget) {
        const piece = gameState.board[selectedSquare.row][selectedSquare.col].piece;
        const isPromotion = piece?.type === 'pawn' && (row === 0 || row === 7);

        if (isPromotion) {
          set({ promotionPending: { from: selectedSquare, to: { row, col } } });
          return;
        }

        const newState = applyMove(gameState, selectedSquare, { row, col });
        set({ gameState: newState, promotionPending: null });
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === gameState.currentTurn) {
      const validMoves = getValidMoves(gameState.board, row, col, gameState.enPassantTarget);
      set({
        gameState: {
          ...gameState,
          selectedSquare: { row, col },
          validMoves,
        }
      });
    } else {
      set({
        gameState: {
          ...gameState,
          selectedSquare: null,
          validMoves: [],
        }
      });
    }
  },

  hoverSquare: (row, col) => {
    set({ hoveredSquare: { row, col } });
  },

  clearHover: () => {
    set({ hoveredSquare: null });
  },

  resetGame: () => {
    set({ gameState: getInitialGameState(), hoveredSquare: null, promotionPending: null });
  },

  setCameraAngle: (angle) => set({ cameraAngle: angle }),
  toggleCoords: () => set(s => ({ showCoords: !s.showCoords })),
  toggleSound: () => set(s => ({ soundEnabled: !s.soundEnabled })),
}));
