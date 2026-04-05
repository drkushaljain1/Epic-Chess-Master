import { useState, useEffect } from 'react';
import { useChessStore } from '@/game/store';
import { Color, PieceType } from '@/game/chess-logic';

const PIECE_SYMBOLS: Record<PieceType, { white: string; black: string }> = {
  king:   { white: '♔', black: '♚' },
  queen:  { white: '♕', black: '♛' },
  rook:   { white: '♖', black: '♜' },
  bishop: { white: '♗', black: '♝' },
  knight: { white: '♘', black: '♞' },
  pawn:   { white: '♙', black: '♟' },
};

const PIECE_VALUES: Record<PieceType, number> = {
  queen: 9, rook: 5, bishop: 3, knight: 3, pawn: 1, king: 0,
};

export function GameUI() {
  const { gameState, resetGame, toggleSound, soundEnabled, toggleCoords, showCoords } = useChessStore();
  const { currentTurn, gameStatus, capturedPieces, moveHistory, winner } = gameState;
  const [showMoves, setShowMoves] = useState(false);
  const [animateStatus, setAnimateStatus] = useState(false);

  useEffect(() => {
    setAnimateStatus(true);
    const t = setTimeout(() => setAnimateStatus(false), 500);
    return () => clearTimeout(t);
  }, [gameStatus, currentTurn]);

  const whiteScore = capturedPieces.black.reduce((a, p) => a + PIECE_VALUES[p.type], 0);
  const blackScore = capturedPieces.white.reduce((a, p) => a + PIECE_VALUES[p.type], 0);

  return (
    <>
      {/* Top status bar */}
      <div className="fixed top-0 left-0 right-0 flex justify-center items-center z-20 p-3">
        <div className="bg-black/80 backdrop-blur-md border border-purple-500/30 rounded-2xl px-6 py-3 flex items-center gap-6 shadow-2xl">
          <div className="text-center">
            <div className="text-gray-400 text-xs uppercase tracking-widest mb-1">Epic Chess</div>
            <StatusBadge status={gameStatus} winner={winner} turn={currentTurn} animate={animateStatus} />
          </div>
        </div>
      </div>

      {/* Left panel - Black player */}
      <PlayerPanel
        color="black"
        isActive={currentTurn === 'black' && gameStatus !== 'checkmate'}
        captured={capturedPieces.white}
        score={blackScore}
        opponentScore={whiteScore}
        side="left"
      />

      {/* Right panel - White player */}
      <PlayerPanel
        color="white"
        isActive={currentTurn === 'white' && gameStatus !== 'checkmate'}
        captured={capturedPieces.black}
        score={whiteScore}
        opponentScore={blackScore}
        side="right"
      />

      {/* Bottom controls */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-3">
        <button
          onClick={resetGame}
          className="bg-black/80 hover:bg-purple-900/80 border border-purple-500/40 text-white text-sm px-5 py-2 rounded-xl transition-all backdrop-blur-md"
        >
          New Game
        </button>
        <button
          onClick={() => setShowMoves(s => !s)}
          className="bg-black/80 hover:bg-blue-900/80 border border-blue-500/40 text-white text-sm px-5 py-2 rounded-xl transition-all backdrop-blur-md"
        >
          {showMoves ? 'Hide' : 'Moves'}
        </button>
        <button
          onClick={toggleCoords}
          className="bg-black/80 hover:bg-indigo-900/80 border border-indigo-500/40 text-white text-sm px-5 py-2 rounded-xl transition-all backdrop-blur-md"
        >
          {showCoords ? 'Coords Off' : 'Coords On'}
        </button>
      </div>

      {/* Move history */}
      {showMoves && (
        <MoveHistory moves={moveHistory} />
      )}

      {/* Game over overlay */}
      {(gameStatus === 'checkmate' || gameStatus === 'stalemate') && (
        <GameOverOverlay
          status={gameStatus}
          winner={winner}
          onReset={resetGame}
        />
      )}

      {/* Check flash */}
      {gameStatus === 'check' && (
        <div className="fixed inset-0 pointer-events-none z-10 border-4 border-red-500/40 rounded-none animate-pulse" />
      )}
    </>
  );
}

function StatusBadge({ status, winner, turn, animate }: { status: string; winner: Color | null; turn: Color; animate: boolean }) {
  let text = '';
  let color = '';

  if (status === 'checkmate') {
    text = `${winner === 'white' ? '♔ White' : '♚ Black'} wins!`;
    color = 'text-yellow-300';
  } else if (status === 'stalemate') {
    text = 'Stalemate — Draw';
    color = 'text-gray-300';
  } else if (status === 'check') {
    text = `${turn === 'white' ? '♔ White' : '♚ Black'} is in Check!`;
    color = 'text-red-400';
  } else {
    text = `${turn === 'white' ? '♔ White' : '♚ Black'}'s Turn`;
    color = turn === 'white' ? 'text-amber-200' : 'text-purple-300';
  }

  return (
    <div className={`text-lg font-bold ${color} transition-all ${animate ? 'scale-110' : 'scale-100'}`}>
      {text}
    </div>
  );
}

function PlayerPanel({ color, isActive, captured, score, opponentScore, side }: {
  color: Color;
  isActive: boolean;
  captured: import('@/game/chess-logic').Piece[];
  score: number;
  opponentScore: number;
  side: 'left' | 'right';
}) {
  const isWhite = color === 'white';
  const advantageStr = score > opponentScore ? `+${score - opponentScore}` : '';

  return (
    <div className={`fixed top-1/2 -translate-y-1/2 z-20 ${side === 'left' ? 'left-4' : 'right-4'}`}>
      <div className={`bg-black/80 backdrop-blur-md border rounded-2xl p-4 w-44 shadow-2xl transition-all
        ${isActive
          ? isWhite
            ? 'border-amber-400/60 shadow-amber-400/20'
            : 'border-purple-500/60 shadow-purple-500/20'
          : 'border-gray-700/30'
        }`}
      >
        {/* Player avatar */}
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-2xl border-2 transition-all
            ${isWhite
              ? 'bg-amber-100/10 border-amber-300/60'
              : 'bg-purple-900/30 border-purple-500/60'
            }
            ${isActive ? 'ring-2 ring-offset-2 ring-offset-transparent ' + (isWhite ? 'ring-amber-400/60' : 'ring-purple-500/60') : ''}`}
          >
            {isWhite ? '♔' : '♚'}
          </div>
          <div>
            <div className={`text-sm font-bold ${isWhite ? 'text-amber-200' : 'text-purple-300'}`}>
              {isWhite ? 'White' : 'Black'}
            </div>
            {advantageStr && (
              <div className="text-xs text-green-400 font-bold">{advantageStr}</div>
            )}
          </div>
        </div>

        {/* Active indicator */}
        {isActive && (
          <div className="flex items-center gap-1 mb-2">
            <div className={`w-2 h-2 rounded-full animate-pulse ${isWhite ? 'bg-amber-400' : 'bg-purple-400'}`} />
            <span className="text-xs text-gray-400">Playing</span>
          </div>
        )}

        {/* Captured pieces */}
        {captured.length > 0 && (
          <div>
            <div className="text-xs text-gray-500 mb-1">Captured</div>
            <div className="flex flex-wrap gap-0.5">
              {captured.map((p, i) => (
                <span key={i} className="text-sm opacity-80">
                  {PIECE_SYMBOLS[p.type][color === 'white' ? 'black' : 'white']}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MoveHistory({ moves }: { moves: import('@/game/chess-logic').Move[] }) {
  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ white: moves[i], black: moves[i + 1], num: Math.floor(i / 2) + 1 });
  }

  function formatMove(move: import('@/game/chess-logic').Move | undefined) {
    if (!move) return '';
    const files = 'abcdefgh';
    const ranks = '87654321';
    const piece = move.piece.type !== 'pawn' ? move.piece.type[0].toUpperCase() : '';
    const cap = move.captured ? 'x' : '';
    const to = `${files[move.to.col]}${ranks[move.to.row]}`;
    const castle = move.isCastling ? (move.to.col > move.from.col ? 'O-O' : 'O-O-O') : null;
    return castle || `${piece}${cap}${to}${move.isPromotion ? '=Q' : ''}`;
  }

  return (
    <div className="fixed bottom-16 right-4 z-20 bg-black/90 backdrop-blur-md border border-gray-700/50 rounded-2xl p-4 w-52 max-h-72 overflow-y-auto shadow-2xl">
      <div className="text-xs text-gray-400 uppercase tracking-widest mb-3">Move History</div>
      {pairs.length === 0 ? (
        <div className="text-xs text-gray-600 italic">No moves yet</div>
      ) : (
        <div className="space-y-1">
          {pairs.map(({ num, white, black }) => (
            <div key={num} className="flex gap-2 text-sm">
              <span className="text-gray-600 w-6">{num}.</span>
              <span className="text-amber-200 w-14">{formatMove(white)}</span>
              <span className="text-purple-300 w-14">{formatMove(black)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GameOverOverlay({ status, winner, onReset }: {
  status: string;
  winner: Color | null;
  onReset: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-black/90 border border-purple-500/50 rounded-3xl p-10 text-center shadow-2xl max-w-sm mx-4">
        <div className="text-6xl mb-4">
          {status === 'checkmate' ? (winner === 'white' ? '♔' : '♚') : '🤝'}
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">
          {status === 'checkmate'
            ? `${winner === 'white' ? 'White' : 'Black'} Wins!`
            : 'Stalemate'
          }
        </h2>
        <p className="text-gray-400 mb-8">
          {status === 'checkmate'
            ? 'The king has fallen. Glory to the victor!'
            : 'No legal moves remain. The game is a draw.'
          }
        </p>
        <button
          onClick={onReset}
          className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-10 py-3 rounded-xl transition-all text-lg shadow-lg shadow-purple-900/50"
        >
          Play Again
        </button>
      </div>
    </div>
  );
}
