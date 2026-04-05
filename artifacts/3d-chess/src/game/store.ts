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
import { playSound, SoundEvent } from './sound';

export type GameMode = 'pvp' | 'ai-white' | 'ai-black';
export type AIDifficulty = 'easy' | 'medium' | 'hard';

interface MoveAnimation {
  pieceId: string;
  from: [number, number, number];
  to: [number, number, number];
  startTime: number;
  duration: number;
}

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
  soundEnabled: boolean;
  stateHistory: GameState[];
  moveAnimation: MoveAnimation | null;

  selectSquare: (row: number, col: number) => void;
  hoverSquare: (row: number, col: number) => void;
  clearHover: () => void;
  resetGame: () => void;
  toggleCoords: () => void;
  setGameMode: (mode: GameMode) => void;
  setDifficulty: (d: AIDifficulty) => void;
  confirmPromotion: (pieceType: PieceType) => void;
  undo: () => void;
  toggleSound: () => void;
  clearAnimation: () => void;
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

function toWorld(row: number, col: number): [number, number, number] {
  return [col - 3.5, 0.07, row - 3.5];
}

function emitSound(state: GameState, hadCapture: boolean) {
  if (state.gameStatus === 'checkmate' || state.gameStatus === 'stalemate') {
    playSound('gameOver');
  } else if (state.gameStatus === 'check') {
    playSound('check');
  } else if (state.lastMove?.isCastling) {
    playSound('castle');
  } else if (state.lastMove?.isPromotion) {
    playSound('promote');
  } else if (hadCapture) {
    playSound('capture');
  } else {
    playSound('move');
  }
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
      const movingPiece = latestState.board[bestMove.from.row][bestMove.from.col].piece;
      const aiState = applyMove(latestState, bestMove.from, bestMove.to);

      const anim: MoveAnimation | null = movingPiece ? {
        pieceId: movingPiece.id,
        from: toWorld(bestMove.from.row, bestMove.from.col),
        to: toWorld(bestMove.to.row, bestMove.to.col),
        startTime: performance.now(),
        duration: 400,
      } : null;

      set({
        gameState: aiState,
        aiThinking: false,
        turnId: currentTurnId + 1,
        lastCapturePos: capturedByAI ? [bestMove.to.col - 3.5, 0.06, bestMove.to.row - 3.5] : null,
        stateHistory: [...get().stateHistory, latestState],
        moveAnimation: anim,
      });
      emitSound(aiState, !!capturedByAI);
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
  soundEnabled: true,
  stateHistory: [],
  moveAnimation: null,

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

        const anim: MoveAnimation | null = piece ? {
          pieceId: piece.id,
          from: toWorld(selectedSquare.row, selectedSquare.col),
          to: toWorld(row, col),
          startTime: performance.now(),
          duration: 350,
        } : null;

        const newTurnId = get().turnId + 1;
        set({
          gameState: newState,
          promotionPending: null,
          lastCapturePos: capturePos,
          turnId: newTurnId,
          stateHistory: [...get().stateHistory, gameState],
          moveAnimation: anim,
        });
        emitSound(newState, !!capturedPiece);
        scheduleAIMove(get, set as any);
        return;
      }
    }

    if (clickedPiece && clickedPiece.color === gameState.currentTurn) {
      playSound('select');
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
    set({
      gameState: stateWithPromo,
      promotionPending: null,
      turnId: newTurnId,
      stateHistory: [...get().stateHistory, gameState],
    });
    playSound('promote');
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
    const { gameMode } = get();
    set({
      gameState: getInitialGameState(),
      hoveredSquare: null,
      promotionPending: null,
      aiThinking: false,
      lastCapturePos: null,
      turnId: newTurnId,
      stateHistory: [],
      moveAnimation: null,
    });

    if (isAITurn(gameMode, 'white')) {
      scheduleAIMove(get, set as any);
    }
  },

  undo: () => {
    const { stateHistory, gameMode, gameState } = get();
    if (stateHistory.length === 0) return;
    if (gameState.gameStatus === 'checkmate' || gameState.gameStatus === 'stalemate') return;

    let popCount = 1;
    if (gameMode !== 'pvp' && stateHistory.length >= 2) popCount = 2;

    const newHistory = stateHistory.slice(0, -popCount);
    const restoredState = stateHistory[stateHistory.length - popCount];

    const newTurnId = get().turnId + 1;
    set({
      gameState: { ...restoredState, selectedSquare: null, validMoves: [] },
      turnId: newTurnId,
      stateHistory: newHistory,
      aiThinking: false,
      lastCapturePos: null,
      promotionPending: null,
      moveAnimation: null,
    });
    playSound('undo');
  },

  toggleCoords: () => set(s => ({ showCoords: !s.showCoords })),
  toggleSound: () => set(s => {
    const next = !s.soundEnabled;
    return { soundEnabled: next };
  }),

  clearAnimation: () => set({ moveAnimation: null }),

  setGameMode: (gameMode) => {
    set({ gameMode });
    get().resetGame();
  },

  setDifficulty: (aiDifficulty) => {
    set({ aiDifficulty });
    get().resetGame();
  },
}));
