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
import { playSound } from './sound';

export type GameMode = 'pvp' | 'ai-white' | 'ai-black';
export type AIDifficulty = 'easy' | 'medium' | 'hard';
export type TimerPreset = 'none' | '3+0' | '5+0' | '10+0' | '15+0';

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
  captureVersion: number;
  turnId: number;
  soundEnabled: boolean;
  stateHistory: GameState[];
  redoHistory: GameState[];
  moveAnimation: MoveAnimation | null;
  timerPreset: TimerPreset;
  whiteTimeMs: number;
  blackTimeMs: number;
  timerRunning: boolean;
  lastTickTime: number;

  selectSquare: (row: number, col: number) => void;
  hoverSquare: (row: number, col: number) => void;
  clearHover: () => void;
  resetGame: () => void;
  toggleCoords: () => void;
  setGameMode: (mode: GameMode) => void;
  setDifficulty: (d: AIDifficulty) => void;
  confirmPromotion: (pieceType: PieceType) => void;
  undo: () => void;
  redo: () => void;
  toggleSound: () => void;
  clearAnimation: () => void;
  setTimerPreset: (p: TimerPreset) => void;
  tickTimer: () => void;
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

function timerMs(preset: TimerPreset): number {
  switch (preset) {
    case 'none': return Infinity;
    case '3+0': return 180_000;
    case '5+0': return 300_000;
    case '10+0': return 600_000;
    case '15+0': return 900_000;
  }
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
      const movingPiece = latestState.board[bestMove.from.row][bestMove.from.col].piece;
      const aiState = applyMove(latestState, bestMove.from, bestMove.to);
      const hadCapture = !!aiState.lastMove?.captured;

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
        lastCapturePos: hadCapture ? [bestMove.to.col - 3.5, 0.06, bestMove.to.row - 3.5] : null,
        captureVersion: hadCapture ? get().captureVersion + 1 : get().captureVersion,
        stateHistory: [...get().stateHistory, latestState],
        redoHistory: [],
        moveAnimation: anim,
        lastTickTime: performance.now(),
      });
      emitSound(aiState, hadCapture);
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
  captureVersion: 0,
  turnId: 0,
  soundEnabled: true,
  stateHistory: [],
  redoHistory: [],
  moveAnimation: null,
  timerPreset: 'none',
  whiteTimeMs: Infinity,
  blackTimeMs: Infinity,
  timerRunning: false,
  lastTickTime: 0,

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

        const newState = applyMove(gameState, selectedSquare, { row, col });
        const hadCapture = !!newState.lastMove?.captured;
        const capturePos: [number, number, number] | null = hadCapture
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
          captureVersion: hadCapture ? get().captureVersion + 1 : get().captureVersion,
          turnId: newTurnId,
          stateHistory: [...get().stateHistory, gameState],
          redoHistory: [],
          moveAnimation: anim,
          timerRunning: true,
          lastTickTime: performance.now(),
        });
        emitSound(newState, hadCapture);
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
    const PROMO_MAP: Record<string, string> = { queen: 'Q', rook: 'R', bishop: 'B', knight: 'N' };
    const lastMove = newState.lastMove ? { ...newState.lastMove } : null;
    if (lastMove && lastMove.san) {
      lastMove.san = lastMove.san.replace(/=[QRBN]/, `=${PROMO_MAP[pieceType] || 'Q'}`);
      lastMove.promoteTo = pieceType;
    }
    const updatedHistory = [...newState.moveHistory];
    if (updatedHistory.length > 0 && lastMove) {
      updatedHistory[updatedHistory.length - 1] = lastMove;
    }
    const stateWithPromo = { ...newState, board: promotedBoard, lastMove, moveHistory: updatedHistory };

    const newTurnId = get().turnId + 1;
    set({
      gameState: stateWithPromo,
      promotionPending: null,
      turnId: newTurnId,
      stateHistory: [...get().stateHistory, gameState],
      redoHistory: [],
      lastTickTime: performance.now(),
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
    const { gameMode, timerPreset } = get();
    const ms = timerMs(timerPreset);
    const shouldStartTimer = timerPreset !== 'none';
    set({
      gameState: getInitialGameState(),
      hoveredSquare: null,
      promotionPending: null,
      aiThinking: false,
      lastCapturePos: null,
      captureVersion: 0,
      turnId: newTurnId,
      stateHistory: [],
      redoHistory: [],
      moveAnimation: null,
      whiteTimeMs: ms,
      blackTimeMs: ms,
      timerRunning: shouldStartTimer,
      lastTickTime: shouldStartTimer ? performance.now() : 0,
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

    const popped = stateHistory.slice(stateHistory.length - popCount);
    const newHistory = stateHistory.slice(0, -popCount);
    const restoredState = popped[0];
    const redoForward = [...popped.slice(1), gameState];

    const newTurnId = get().turnId + 1;
    set({
      gameState: { ...restoredState, selectedSquare: null, validMoves: [] },
      turnId: newTurnId,
      stateHistory: newHistory,
      redoHistory: [...redoForward, ...get().redoHistory],
      aiThinking: false,
      lastCapturePos: null,
      promotionPending: null,
      moveAnimation: null,
    });
    playSound('undo');
  },

  redo: () => {
    const { redoHistory, gameMode, gameState } = get();
    if (redoHistory.length === 0) return;

    let takeCount = 1;
    if (gameMode !== 'pvp') {
      takeCount = Math.min(redoHistory.length, 2);
    }

    const toRestore = redoHistory.slice(0, takeCount);
    const newRedo = redoHistory.slice(takeCount);
    const finalState = toRestore[takeCount - 1];

    const newHistory = [...get().stateHistory, gameState, ...toRestore.slice(0, -1)];

    const newTurnId = get().turnId + 1;
    set({
      gameState: { ...finalState, selectedSquare: null, validMoves: [] },
      turnId: newTurnId,
      stateHistory: newHistory,
      redoHistory: newRedo,
      aiThinking: false,
      lastCapturePos: null,
      promotionPending: null,
      moveAnimation: null,
    });
    playSound('move');
  },

  toggleCoords: () => set(s => ({ showCoords: !s.showCoords })),
  toggleSound: () => set(s => ({ soundEnabled: !s.soundEnabled })),

  clearAnimation: () => set({ moveAnimation: null }),

  setTimerPreset: (timerPreset) => {
    set({ timerPreset });
    get().resetGame();
  },

  tickTimer: () => {
    const { timerRunning, timerPreset, gameState, lastTickTime } = get();
    if (!timerRunning || timerPreset === 'none') return;
    if (gameState.gameStatus === 'checkmate' || gameState.gameStatus === 'stalemate') return;

    const now = performance.now();
    if (lastTickTime === 0) { set({ lastTickTime: now }); return; }
    const delta = now - lastTickTime;

    if (gameState.currentTurn === 'white') {
      const next = get().whiteTimeMs - delta;
      if (next <= 0) {
        set({
          whiteTimeMs: 0,
          timerRunning: false,
          lastTickTime: now,
          gameState: { ...gameState, gameStatus: 'checkmate', winner: 'black' },
        });
        playSound('gameOver');
      } else {
        set({ whiteTimeMs: next, lastTickTime: now });
      }
    } else {
      const next = get().blackTimeMs - delta;
      if (next <= 0) {
        set({
          blackTimeMs: 0,
          timerRunning: false,
          lastTickTime: now,
          gameState: { ...gameState, gameStatus: 'checkmate', winner: 'white' },
        });
        playSound('gameOver');
      } else {
        set({ blackTimeMs: next, lastTickTime: now });
      }
    }
  },

  setGameMode: (gameMode) => {
    set({ gameMode });
    get().resetGame();
  },

  setDifficulty: (aiDifficulty) => {
    set({ aiDifficulty });
    get().resetGame();
  },
}));
