export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';
export type Color = 'white' | 'black';

export interface Piece {
  type: PieceType;
  color: Color;
  id: string;
  hasMoved?: boolean;
}

export interface Square {
  piece: Piece | null;
  row: number;
  col: number;
}

export type Board = Square[][];

export interface Move {
  from: { row: number; col: number };
  to: { row: number; col: number };
  piece: Piece;
  captured?: Piece;
  isEnPassant?: boolean;
  isCastling?: boolean;
  isPromotion?: boolean;
  promoteTo?: PieceType;
  resultStatus?: 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw';
  san?: string;
}

export interface GameState {
  board: Board;
  currentTurn: Color;
  selectedSquare: { row: number; col: number } | null;
  validMoves: { row: number; col: number }[];
  moveHistory: Move[];
  capturedPieces: { white: Piece[]; black: Piece[] };
  gameStatus: 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw';
  lastMove: Move | null;
  enPassantTarget: { row: number; col: number } | null;
  winner: Color | null;
}

function createPiece(type: PieceType, color: Color, id: string): Piece {
  return { type, color, id };
}

export function initializeBoard(): Board {
  const board: Board = Array(8).fill(null).map((_, row) =>
    Array(8).fill(null).map((_, col) => ({ piece: null, row, col }))
  );

  const backRow: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

  backRow.forEach((type, col) => {
    board[0][col].piece = createPiece(type, 'black', `black-${type}-${col}`);
    board[7][col].piece = createPiece(type, 'white', `white-${type}-${col}`);
  });

  for (let col = 0; col < 8; col++) {
    board[1][col].piece = createPiece('pawn', 'black', `black-pawn-${col}`);
    board[6][col].piece = createPiece('pawn', 'white', `white-pawn-${col}`);
  }

  return board;
}

export function getInitialGameState(): GameState {
  return {
    board: initializeBoard(),
    currentTurn: 'white',
    selectedSquare: null,
    validMoves: [],
    moveHistory: [],
    capturedPieces: { white: [], black: [] },
    gameStatus: 'playing',
    lastMove: null,
    enPassantTarget: null,
    winner: null,
  };
}

function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function getPawnMoves(board: Board, row: number, col: number, color: Color, enPassantTarget: { row: number; col: number } | null): { row: number; col: number }[] {
  const moves: { row: number; col: number }[] = [];
  const dir = color === 'white' ? -1 : 1;
  const startRow = color === 'white' ? 6 : 1;

  if (isInBounds(row + dir, col) && !board[row + dir][col].piece) {
    moves.push({ row: row + dir, col });
    if (row === startRow && !board[row + 2 * dir][col].piece) {
      moves.push({ row: row + 2 * dir, col });
    }
  }

  for (const dc of [-1, 1]) {
    if (isInBounds(row + dir, col + dc)) {
      const target = board[row + dir][col + dc].piece;
      if (target && target.color !== color) {
        moves.push({ row: row + dir, col: col + dc });
      }
      if (enPassantTarget && enPassantTarget.row === row + dir && enPassantTarget.col === col + dc) {
        moves.push({ row: row + dir, col: col + dc });
      }
    }
  }

  return moves;
}

function getRookMoves(board: Board, row: number, col: number, color: Color): { row: number; col: number }[] {
  const moves: { row: number; col: number }[] = [];
  const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];

  for (const [dr, dc] of directions) {
    let r = row + dr, c = col + dc;
    while (isInBounds(r, c)) {
      const piece = board[r][c].piece;
      if (!piece) {
        moves.push({ row: r, col: c });
      } else {
        if (piece.color !== color) moves.push({ row: r, col: c });
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return moves;
}

function getBishopMoves(board: Board, row: number, col: number, color: Color): { row: number; col: number }[] {
  const moves: { row: number; col: number }[] = [];
  const directions = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  for (const [dr, dc] of directions) {
    let r = row + dr, c = col + dc;
    while (isInBounds(r, c)) {
      const piece = board[r][c].piece;
      if (!piece) {
        moves.push({ row: r, col: c });
      } else {
        if (piece.color !== color) moves.push({ row: r, col: c });
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return moves;
}

function getKnightMoves(board: Board, row: number, col: number, color: Color): { row: number; col: number }[] {
  const moves: { row: number; col: number }[] = [];
  const offsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];

  for (const [dr, dc] of offsets) {
    const r = row + dr, c = col + dc;
    if (isInBounds(r, c)) {
      const piece = board[r][c].piece;
      if (!piece || piece.color !== color) {
        moves.push({ row: r, col: c });
      }
    }
  }

  return moves;
}

function getKingMoves(board: Board, row: number, col: number, color: Color): { row: number; col: number }[] {
  const moves: { row: number; col: number }[] = [];
  const offsets = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

  for (const [dr, dc] of offsets) {
    const r = row + dr, c = col + dc;
    if (isInBounds(r, c)) {
      const piece = board[r][c].piece;
      if (!piece || piece.color !== color) {
        moves.push({ row: r, col: c });
      }
    }
  }

  return moves;
}

export function getRawMoves(board: Board, row: number, col: number, enPassantTarget: { row: number; col: number } | null): { row: number; col: number }[] {
  const piece = board[row][col].piece;
  if (!piece) return [];

  switch (piece.type) {
    case 'pawn': return getPawnMoves(board, row, col, piece.color, enPassantTarget);
    case 'rook': return getRookMoves(board, row, col, piece.color);
    case 'bishop': return getBishopMoves(board, row, col, piece.color);
    case 'queen': return [...getRookMoves(board, row, col, piece.color), ...getBishopMoves(board, row, col, piece.color)];
    case 'knight': return getKnightMoves(board, row, col, piece.color);
    case 'king': return getKingMoves(board, row, col, piece.color);
    default: return [];
  }
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(sq => ({
    ...sq,
    piece: sq.piece ? { ...sq.piece } : null
  })));
}

export function isSquareAttacked(board: Board, row: number, col: number, byColor: Color): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c].piece;
      if (piece && piece.color === byColor) {
        const moves = getRawMoves(board, r, c, null);
        if (moves.some(m => m.row === row && m.col === col)) return true;
      }
    }
  }
  return false;
}

export function findKing(board: Board, color: Color): { row: number; col: number } | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c].piece;
      if (piece && piece.type === 'king' && piece.color === color) return { row: r, col: c };
    }
  }
  return null;
}

export function isInCheck(board: Board, color: Color): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const opponent: Color = color === 'white' ? 'black' : 'white';
  return isSquareAttacked(board, kingPos.row, kingPos.col, opponent);
}

export function applyMoveToBoard(board: Board, move: Move): Board {
  const newBoard = cloneBoard(board);
  const piece = newBoard[move.from.row][move.from.col].piece;
  if (!piece) return newBoard;

  newBoard[move.to.row][move.to.col].piece = { ...piece, hasMoved: true };
  newBoard[move.from.row][move.from.col].piece = null;

  if (move.isEnPassant) {
    const captureRow = piece.color === 'white' ? move.to.row + 1 : move.to.row - 1;
    newBoard[captureRow][move.to.col].piece = null;
  }

  if (move.isCastling) {
    const rookFromCol = move.to.col > move.from.col ? 7 : 0;
    const rookToCol = move.to.col > move.from.col ? move.to.col - 1 : move.to.col + 1;
    const rook = newBoard[move.from.row][rookFromCol].piece;
    if (rook) {
      newBoard[move.from.row][rookToCol].piece = { ...rook, hasMoved: true };
      newBoard[move.from.row][rookFromCol].piece = null;
    }
  }

  if (move.isPromotion && move.promoteTo) {
    const promoted = newBoard[move.to.row][move.to.col].piece;
    if (promoted) {
      newBoard[move.to.row][move.to.col].piece = { ...promoted, type: move.promoteTo };
    }
  }

  return newBoard;
}

export function getValidMoves(board: Board, row: number, col: number, enPassantTarget: { row: number; col: number } | null): { row: number; col: number }[] {
  const piece = board[row][col].piece;
  if (!piece) return [];

  let rawMoves = getRawMoves(board, row, col, enPassantTarget);

  // Castling
  if (piece.type === 'king' && !piece.hasMoved) {
    const opponent: Color = piece.color === 'white' ? 'black' : 'white';
    if (!isInCheck(board, piece.color)) {
      // Kingside
      const rookKS = board[row][7].piece;
      if (rookKS && rookKS.type === 'rook' && !rookKS.hasMoved && !board[row][5].piece && !board[row][6].piece) {
        if (!isSquareAttacked(board, row, 5, opponent) && !isSquareAttacked(board, row, 6, opponent)) {
          rawMoves.push({ row, col: 6 });
        }
      }
      // Queenside
      const rookQS = board[row][0].piece;
      if (rookQS && rookQS.type === 'rook' && !rookQS.hasMoved && !board[row][1].piece && !board[row][2].piece && !board[row][3].piece) {
        if (!isSquareAttacked(board, row, 2, opponent) && !isSquareAttacked(board, row, 3, opponent)) {
          rawMoves.push({ row, col: 2 });
        }
      }
    }
  }

  return rawMoves.filter(move => {
    const captured = board[move.row][move.col].piece;
    const isEnPassant = piece.type === 'pawn' && enPassantTarget && move.row === enPassantTarget.row && move.col === enPassantTarget.col;
    const isCastling = piece.type === 'king' && Math.abs(move.col - col) === 2;
    const isPromotion = piece.type === 'pawn' && (move.row === 0 || move.row === 7);

    const m: Move = {
      from: { row, col },
      to: move,
      piece,
      captured: captured || undefined,
      isEnPassant: !!isEnPassant,
      isCastling: !!isCastling,
      isPromotion: !!isPromotion,
      promoteTo: isPromotion ? 'queen' : undefined,
    };

    const newBoard = applyMoveToBoard(board, m);
    return !isInCheck(newBoard, piece.color);
  });
}

export function hasAnyValidMoves(board: Board, color: Color, enPassantTarget: { row: number; col: number } | null): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c].piece;
      if (piece && piece.color === color) {
        const moves = getValidMoves(board, r, c, enPassantTarget);
        if (moves.length > 0) return true;
      }
    }
  }
  return false;
}

const PIECE_SAN: Record<PieceType, string> = { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: '' };
const FILES = 'abcdefgh';
const RANKS = '87654321';

function computeSAN(board: Board, move: Move): string {
  let suffix = '';
  if (move.resultStatus === 'checkmate') suffix = '#';
  else if (move.resultStatus === 'check') suffix = '+';

  if (move.isCastling) return (move.to.col > move.from.col ? 'O-O' : 'O-O-O') + suffix;

  const piece = PIECE_SAN[move.piece.type];
  const cap = move.captured ? 'x' : '';
  const fromFile = move.piece.type === 'pawn' && move.captured ? FILES[move.from.col] : '';
  const dest = `${FILES[move.to.col]}${RANKS[move.to.row]}`;
  const promo = move.isPromotion ? `=${PIECE_SAN[move.promoteTo || 'queen']}` : '';

  let disambig = '';
  if (move.piece.type !== 'pawn' && move.piece.type !== 'king') {
    const samePieces: { row: number; col: number }[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c].piece;
        if (p && p.type === move.piece.type && p.color === move.piece.color && !(r === move.from.row && c === move.from.col)) {
          const moves = getValidMoves(board, r, c, null);
          if (moves.some(m => m.row === move.to.row && m.col === move.to.col)) {
            samePieces.push({ row: r, col: c });
          }
        }
      }
    }
    if (samePieces.length > 0) {
      if (samePieces.every(p => p.col !== move.from.col)) {
        disambig = FILES[move.from.col];
      } else if (samePieces.every(p => p.row !== move.from.row)) {
        disambig = RANKS[move.from.row];
      } else {
        disambig = `${FILES[move.from.col]}${RANKS[move.from.row]}`;
      }
    }
  }

  return `${piece}${disambig}${fromFile}${cap}${dest}${promo}${suffix}`;
}

export function applyMove(state: GameState, from: { row: number; col: number }, to: { row: number; col: number }): GameState {
  const piece = state.board[from.row][from.col].piece;
  if (!piece) return state;

  const captured = state.board[to.row][to.col].piece;
  const isEnPassant = piece.type === 'pawn' && state.enPassantTarget?.row === to.row && state.enPassantTarget?.col === to.col;
  const isCastling = piece.type === 'king' && Math.abs(to.col - from.col) === 2;
  const isPromotion = piece.type === 'pawn' && (to.row === 0 || to.row === 7);

  let enPassantCaptured: Piece | undefined;
  if (isEnPassant) {
    const captureRow = piece.color === 'white' ? to.row + 1 : to.row - 1;
    enPassantCaptured = state.board[captureRow][to.col].piece || undefined;
  }

  const move: Move = {
    from,
    to,
    piece,
    captured: captured || enPassantCaptured,
    isEnPassant,
    isCastling,
    isPromotion,
    promoteTo: isPromotion ? 'queen' : undefined,
  };

  const newBoard = applyMoveToBoard(state.board, move);
  const nextTurn: Color = piece.color === 'white' ? 'black' : 'white';

  let newEnPassantTarget: { row: number; col: number } | null = null;
  if (piece.type === 'pawn' && Math.abs(to.row - from.row) === 2) {
    newEnPassantTarget = { row: (from.row + to.row) / 2, col: to.col };
  }

  const newCapturedPieces = {
    white: [...state.capturedPieces.white],
    black: [...state.capturedPieces.black],
  };
  if (move.captured) {
    if (move.captured.color === 'white') {
      newCapturedPieces.white.push(move.captured);
    } else {
      newCapturedPieces.black.push(move.captured);
    }
  }

  const inCheck = isInCheck(newBoard, nextTurn);
  const hasMoves = hasAnyValidMoves(newBoard, nextTurn, newEnPassantTarget);

  let gameStatus: GameState['gameStatus'] = 'playing';
  let winner: Color | null = null;

  if (!hasMoves) {
    if (inCheck) {
      gameStatus = 'checkmate';
      winner = piece.color;
    } else {
      gameStatus = 'stalemate';
    }
  } else if (inCheck) {
    gameStatus = 'check';
  }

  move.resultStatus = gameStatus;
  move.san = computeSAN(state.board, move);

  return {
    ...state,
    board: newBoard,
    currentTurn: nextTurn,
    selectedSquare: null,
    validMoves: [],
    moveHistory: [...state.moveHistory, move],
    capturedPieces: newCapturedPieces,
    gameStatus,
    lastMove: move,
    enPassantTarget: newEnPassantTarget,
    winner,
  };
}

export function getPieceValue(type: PieceType): number {
  switch (type) {
    case 'queen': return 9;
    case 'rook': return 5;
    case 'bishop': return 3;
    case 'knight': return 3;
    case 'pawn': return 1;
    case 'king': return 100;
    default: return 0;
  }
}
