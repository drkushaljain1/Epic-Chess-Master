import {
  Board,
  Color,
  PieceType,
  GameState,
  getValidMoves,
  applyMove,
  cloneBoard,
  isInCheck,
} from './chess-logic';

const PIECE_VALUES: Record<PieceType, number> = {
  pawn: 100,
  knight: 320,
  bishop: 330,
  rook: 500,
  queen: 900,
  king: 20000,
};

// Position bonus tables (from black's perspective; flip for white)
const PAWN_TABLE = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [ 5,  5, 10, 25, 25, 10,  5,  5],
  [ 0,  0,  0, 20, 20,  0,  0,  0],
  [ 5, -5,-10,  0,  0,-10, -5,  5],
  [ 5, 10, 10,-20,-20, 10, 10,  5],
  [ 0,  0,  0,  0,  0,  0,  0,  0],
];

const KNIGHT_TABLE = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50],
];

const BISHOP_TABLE = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5, 10, 10,  5,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20],
];

const ROOK_TABLE = [
  [ 0,  0,  0,  0,  0,  0,  0,  0],
  [ 5, 10, 10, 10, 10, 10, 10,  5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [ 0,  0,  0,  5,  5,  0,  0,  0],
];

const QUEEN_TABLE = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [ -5,  0,  5,  5,  5,  5,  0, -5],
  [  0,  0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  0,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20],
];

const KING_TABLE = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [ 20, 20,  0,  0,  0,  0, 20, 20],
  [ 20, 30, 10,  0,  0, 10, 30, 20],
];

function getPosBonus(type: PieceType, row: number, col: number, color: Color): number {
  const r = color === 'white' ? 7 - row : row;
  switch (type) {
    case 'pawn':   return PAWN_TABLE[r][col];
    case 'knight': return KNIGHT_TABLE[r][col];
    case 'bishop': return BISHOP_TABLE[r][col];
    case 'rook':   return ROOK_TABLE[r][col];
    case 'queen':  return QUEEN_TABLE[r][col];
    case 'king':   return KING_TABLE[r][col];
    default: return 0;
  }
}

function evaluateBoard(board: Board, color: Color): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c].piece;
      if (!piece) continue;
      const value = PIECE_VALUES[piece.type] + getPosBonus(piece.type, r, c, piece.color);
      score += piece.color === color ? value : -value;
    }
  }
  return score;
}

interface SearchMove {
  from: { row: number; col: number };
  to: { row: number; col: number };
  score: number;
}

function getAllMoves(state: GameState, color: Color): Array<{ from: { row: number; col: number }; to: { row: number; col: number } }> {
  const moves: Array<{ from: { row: number; col: number }; to: { row: number; col: number } }> = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = state.board[r][c].piece;
      if (piece && piece.color === color) {
        const targets = getValidMoves(state.board, r, c, state.enPassantTarget);
        for (const t of targets) {
          moves.push({ from: { row: r, col: c }, to: t });
        }
      }
    }
  }
  return moves;
}

function minimax(state: GameState, depth: number, alpha: number, beta: number, maximizing: boolean, aiColor: Color): number {
  if (depth === 0) return evaluateBoard(state.board, aiColor);

  const currentColor: Color = maximizing ? aiColor : (aiColor === 'white' ? 'black' : 'white');
  const moves = getAllMoves(state, currentColor);

  if (moves.length === 0) {
    if (isInCheck(state.board, currentColor)) {
      return maximizing ? -100000 : 100000;
    }
    return 0; // stalemate
  }

  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const newState = applyMove(state, move.from, move.to);
      const val = minimax(newState, depth - 1, alpha, beta, false, aiColor);
      best = Math.max(best, val);
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const newState = applyMove(state, move.from, move.to);
      const val = minimax(newState, depth - 1, alpha, beta, true, aiColor);
      best = Math.min(best, val);
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function getBestMove(state: GameState, depth: number = 3): { from: { row: number; col: number }; to: { row: number; col: number } } | null {
  const aiColor = state.currentTurn;
  const moves = getAllMoves(state, aiColor);
  if (moves.length === 0) return null;

  let bestScore = -Infinity;
  let bestMove = moves[0];

  // Shuffle for variety at equal scores
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [moves[i], moves[j]] = [moves[j], moves[i]];
  }

  for (const move of moves) {
    const newState = applyMove(state, move.from, move.to);
    const score = minimax(newState, depth - 1, -Infinity, Infinity, false, aiColor);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}
