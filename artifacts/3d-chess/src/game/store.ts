import { create } from 'zustand';
import {
  GameState,
  getInitialGameState,
  getValidMoves,
  applyMove,
  Color,
  PieceType,
} from './chess-logic';
import { getBestMove } from './ai';

export type GameMode = 'pvp' | 'ai-white' | 'ai-black';
export type AIDifficulty = 'easy' | 'medium' | 'hard';

interface ChessStore {
  gameState: GameState;
  hoveredSquare: { row: number; col: number } | null;
  promotionPending: { from: { row: number; col: number }; to: { row: number; col: number } } | null;
  showCoords: boolean;
  gameMode: GameMode;
  aiDifficulty: AIDifficulty;
  aiThinking: boolean;
  lastCapturePos: [number, number, number] | null;
  turnId: number;

  selectSquare: (row: number, col: number) => void;
  hoverSquare: (row: number, col: number) => void;
  clearHover: () => void;
  resetGame: () => void;
  toggleCoords: () => void;
  setGameMode: (mode: GameMode) => void;
  setDifficulty: (d: AIDifficulty) => void;
  confirmPromotion: (pieceType: PieceType) => void;
}

function getAIDepth(difficulty: AIDifficulty): number {
  switch (difficulty) {
    case 'easy': return 1;
    case 'medium': return 2;
    case 'hard': return 3;
  }
}

function isAITurn(gameMode: GameMode, turn: Color): boolean {
  if (gameMode === 'ai-black' && turn === 'black') return true;
  if (gameMode === 'ai-white' && turn === 'white') return true;
  return false;
}

function scheduleAIMove(get: () => ChessStore, set: (partial: Partial<ChessStore>) => void) {
  const { gameMode, aiDifficulty, gameState } = get();
  if (!isAITurn(gameMode, gameState.currentTurn)) return;
  if (gameState.gameStatus === 'checkmate' || gameState.gameStatus === 'stalemate') return;

  const currentTurnId = get().turnId;
  set({ aiThinking: true });
  const depth = getAIDepth(aiDifficulty);

  setTimeout(() => {
    if (get().turnId !== currentTurnId) return;

    const { gameState: latestState } = get();
    const bestMove = getBestMove(latestState, depth);
    if (bestMove && get().turnId === currentTurnId) {
      const capturedByAI = latestState.board[bestMove.to.row][bestMove.to.col].piece;
      const aiState = applyMove(latestState, bestMove.from, bestMove.to);
      set({
        gameState: aiState,
        aiThinking: false,
        turnId: currentTurnId + 1,
        lastCapturePos: capturedByAI ? [bestMove.to.col - 3.5, 0.06, bestMove.to.row - 3.5] : null,
      });
    } else {
      set({ aiThinking: false });
    }
  }, 400);
}

export const useChessStore = create<ChessStore>((set, get) => ({
  gameState: getInitialGameState(),
  hoveredSquare: null,
  promotionPending: null,
  showCoords: true,
  gameMode: 'ai-black',
  aiDifficulty: 'medium',
  aiThinking: false,
  lastCapturePos: null,
  turnId: 0,

  selectSquare: (row, col) => {
    const { gameState, promotionPending, gameMode } = get();
    if (gameState.gameStatus === 'checkmate' || gameState.gameStatus === 'stalemate') return;
    if (promotionPending) return;
    if (isAITurn(gameMode, gameState.currentTurn)) return;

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

        const capturedPiece = gameState.board[row][col].piece;
        const newState = applyMove(gameState, selectedSquare, { row, col });
        const capturePos: [number, number, number] | null = capturedPiece
          ? [col - 3.5, 0.06, row - 3.5]
          : null;

        const newTurnId = get().turnId + 1;
        set({ gameState: newState, promotionPending: null, lastCapturePos: capturePos, turnId: newTurnId });

        scheduleAIMove(get, set as any);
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

  confirmPromotion: (pieceType: PieceType) => {
    const { promotionPending, gameState } = get();
    if (!promotionPending) return;
    const newState = applyMove(
      { ...gameState },
      promotionPending.from,
      { ...promotionPending.to }
    );
    const promotedBoard = newState.board.map(r => r.map(sq => ({ ...sq, piece: sq.piece ? { ...sq.piece } : null })));
    const p = promotedBoard[promotionPending.to.row][promotionPending.to.col].piece;
    if (p) p.type = pieceType;
    const stateWithPromo = { ...newState, board: promotedBoard };

    const newTurnId = get().turnId + 1;
    set({ gameState: stateWithPromo, promotionPending: null, turnId: newTurnId });

    scheduleAIMove(get, set as any);
  },

  hoverSquare: (row, col) => {
    set({ hoveredSquare: { row, col } });
  },

  clearHover: () => {
    set({ hoveredSquare: null });
  },

  resetGame: () => {
    const newTurnId = get().turnId + 1000;
    const { gameMode, aiDifficulty } = get();
    set({
      gameState: getInitialGameState(),
      hoveredSquare: null,
      promotionPending: null,
      aiThinking: false,
      lastCapturePos: null,
      turnId: newTurnId,
    });

    if (isAITurn(gameMode, 'white')) {
      scheduleAIMove(get, set as any);
    }
  },

  toggleCoords: () => set(s => ({ showCoords: !s.showCoords })),

  setGameMode: (gameMode) => {
    set({ gameMode });
    get().resetGame();
  },

  setDifficulty: (aiDifficulty) => {
    set({ aiDifficulty });
    get().resetGame();
  },
}));
