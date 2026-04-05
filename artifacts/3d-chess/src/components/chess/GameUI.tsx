import { useState, useEffect, useRef } from 'react';
import { useChessStore, GameMode, AIDifficulty, TimerPreset } from '@/game/store';
import { Color, PieceType } from '@/game/chess-logic';
import { setSoundEnabled } from '@/game/sound';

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

function formatTime(ms: number): string {
  if (!isFinite(ms)) return '∞';
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export function GameUI() {
  const {
    gameState, resetGame, toggleCoords, showCoords,
    gameMode, setGameMode, aiDifficulty, setDifficulty,
    aiThinking, promotionPending, confirmPromotion,
    undo, redo, stateHistory, redoHistory, soundEnabled, toggleSound,
    timerPreset, setTimerPreset, whiteTimeMs, blackTimeMs, tickTimer,
  } = useChessStore();
  const { currentTurn, gameStatus, capturedPieces, moveHistory, winner } = gameState;
  const [showMoves, setShowMoves] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [statusPulse, setStatusPulse] = useState(false);

  useEffect(() => {
    setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    setStatusPulse(true);
    const t = setTimeout(() => setStatusPulse(false), 600);
    return () => clearTimeout(t);
  }, [gameStatus, currentTurn]);

  useEffect(() => {
    if (timerPreset === 'none') return;
    const isGameOver = gameStatus === 'checkmate' || gameStatus === 'stalemate';
    if (isGameOver) return;
    const id = setInterval(tickTimer, 100);
    return () => clearInterval(id);
  }, [timerPreset, tickTimer, gameStatus]);

  const whiteScore = capturedPieces.black.reduce((a, p) => a + PIECE_VALUES[p.type], 0);
  const blackScore = capturedPieces.white.reduce((a, p) => a + PIECE_VALUES[p.type], 0);
  const isGameOver = gameStatus === 'checkmate' || gameStatus === 'stalemate';
  const canUndo = stateHistory.length > 0 && !isGameOver && !aiThinking;
  const canRedo = redoHistory.length > 0 && !isGameOver && !aiThinking;

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-20 flex justify-center pt-3 px-3 pointer-events-none">
        <div className="bg-black/75 backdrop-blur-xl border border-white/10 rounded-2xl px-6 py-2.5 flex items-center gap-5 shadow-2xl pointer-events-auto">
          {timerPreset !== 'none' && (
            <div className={`font-mono text-sm px-2 py-0.5 rounded ${currentTurn === 'black' ? 'bg-purple-900/50 text-purple-200' : 'bg-black/30 text-gray-500'}`}>
              {formatTime(blackTimeMs)}
            </div>
          )}

          <div className="text-center min-w-[180px]">
            <div className={`text-base font-bold transition-all duration-300 ${statusPulse ? 'scale-105' : 'scale-100'} ${getStatusColor(gameStatus, winner, currentTurn)}`}>
              {getStatusText(gameStatus, winner, currentTurn, aiThinking)}
            </div>
            <div className="text-[10px] text-gray-600 mt-0.5">
              Move {Math.ceil(moveHistory.length / 2) || 0}
            </div>
          </div>

          {timerPreset !== 'none' && (
            <div className={`font-mono text-sm px-2 py-0.5 rounded ${currentTurn === 'white' ? 'bg-amber-900/50 text-amber-200' : 'bg-black/30 text-gray-500'}`}>
              {formatTime(whiteTimeMs)}
            </div>
          )}

          {gameMode !== 'pvp' && (
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${aiThinking ? 'bg-purple-900/50 text-purple-300 animate-pulse' : 'bg-black/30 text-gray-500'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${aiThinking ? 'bg-purple-400 animate-ping' : 'bg-gray-600'}`} />
              {aiThinking ? 'AI thinking…' : `AI (${aiDifficulty})`}
            </div>
          )}
        </div>
      </div>

      <PlayerPanel
        color="black"
        isActive={currentTurn === 'black' && !isGameOver && !aiThinking}
        isAI={gameMode === 'ai-black'}
        captured={capturedPieces.white}
        score={blackScore}
        opponentScore={whiteScore}
        side="left"
        timeMs={timerPreset !== 'none' ? blackTimeMs : undefined}
      />

      <PlayerPanel
        color="white"
        isActive={currentTurn === 'white' && !isGameOver && !aiThinking}
        isAI={gameMode === 'ai-white'}
        captured={capturedPieces.black}
        score={whiteScore}
        opponentScore={blackScore}
        side="right"
        timeMs={timerPreset !== 'none' ? whiteTimeMs : undefined}
      />

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        <Btn onClick={resetGame}>New Game</Btn>
        <Btn onClick={undo} disabled={!canUndo}>↩ Undo</Btn>
        <Btn onClick={redo} disabled={!canRedo}>↪ Redo</Btn>
        <Btn onClick={() => setShowSettings(s => !s)} active={showSettings}>Settings</Btn>
        <Btn onClick={() => setShowMoves(s => !s)} active={showMoves}>Moves {moveHistory.length > 0 ? `(${Math.ceil(moveHistory.length / 2)})` : ''}</Btn>
      </div>

      {showSettings && (
        <SettingsPanel
          gameMode={gameMode}
          setGameMode={setGameMode}
          aiDifficulty={aiDifficulty}
          setDifficulty={setDifficulty}
          showCoords={showCoords}
          toggleCoords={toggleCoords}
          soundEnabled={soundEnabled}
          toggleSound={toggleSound}
          timerPreset={timerPreset}
          setTimerPreset={setTimerPreset}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showMoves && (
        <MoveHistory moves={moveHistory} onClose={() => setShowMoves(false)} />
      )}

      {promotionPending && (
        <PromotionDialog
          color={gameState.board[promotionPending.from.row][promotionPending.from.col].piece?.color || 'white'}
          onSelect={confirmPromotion}
        />
      )}

      {isGameOver && (
        <GameOverOverlay status={gameStatus} winner={winner} onReset={resetGame} />
      )}

      {gameStatus === 'check' && (
        <div className="fixed inset-0 pointer-events-none z-10 rounded-none animate-pulse" style={{ boxShadow: 'inset 0 0 60px rgba(255,34,68,0.35)' }} />
      )}

      <div className="fixed bottom-14 left-4 z-10 text-gray-700 text-[11px] leading-5 select-none">
        <div>Click piece → click destination to move</div>
        <div>Drag to orbit · Scroll to zoom</div>
      </div>
    </>
  );
}

function Btn({ children, onClick, active, disabled }: { children: React.ReactNode; onClick: () => void; active?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`text-sm px-4 py-2 rounded-xl border transition-all backdrop-blur-md font-medium
        ${disabled ? 'opacity-30 cursor-not-allowed bg-black/50 border-white/5 text-gray-600' :
          active
          ? 'bg-purple-800/70 border-purple-400/50 text-white'
          : 'bg-black/75 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white'
        }`}
    >
      {children}
    </button>
  );
}

function getStatusText(status: string, winner: Color | null, turn: Color, aiThinking: boolean): string {
  if (status === 'checkmate') return winner === 'white' ? '♔ White Wins!' : '♚ Black Wins!';
  if (status === 'stalemate') return 'Stalemate — Draw';
  if (status === 'check') return `${turn === 'white' ? '♔ White' : '♚ Black'} is in Check!`;
  if (aiThinking) return 'Opponent is thinking…';
  return `${turn === 'white' ? '♔ White' : '♚ Black'}'s Turn`;
}

function getStatusColor(status: string, winner: Color | null, turn: Color): string {
  if (status === 'checkmate') return 'text-yellow-300';
  if (status === 'stalemate') return 'text-gray-300';
  if (status === 'check') return 'text-red-400';
  return turn === 'white' ? 'text-amber-200' : 'text-purple-300';
}

function PlayerPanel({ color, isActive, isAI, captured, score, opponentScore, side, timeMs }: {
  color: Color; isActive: boolean; isAI: boolean;
  captured: import('@/game/chess-logic').Piece[];
  score: number; opponentScore: number; side: 'left' | 'right';
  timeMs?: number;
}) {
  const isWhite = color === 'white';
  const adv = score > opponentScore ? `+${score - opponentScore}` : '';
  const capturerColor = color === 'white' ? 'black' : 'white';

  return (
    <div className={`fixed top-1/2 -translate-y-1/2 z-20 ${side === 'left' ? 'left-3' : 'right-3'}`}>
      <div className={`bg-black/80 backdrop-blur-xl rounded-2xl p-4 w-44 shadow-2xl transition-all duration-300 border
        ${isActive
          ? isWhite ? 'border-amber-400/50 shadow-amber-500/15' : 'border-purple-500/50 shadow-purple-500/15'
          : 'border-white/8'
        }`}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl transition-all border
            ${isWhite ? 'bg-amber-100/10 border-amber-300/30' : 'bg-purple-900/30 border-purple-500/30'}
            ${isActive ? 'shadow-lg ' + (isWhite ? 'shadow-amber-400/25' : 'shadow-purple-500/25') : ''}
          `}>
            {isWhite ? '♔' : '♚'}
          </div>
          <div>
            <div className={`text-sm font-bold leading-tight ${isWhite ? 'text-amber-200' : 'text-purple-300'}`}>
              {isWhite ? 'White' : 'Black'}
            </div>
            {isAI && <div className="text-[10px] text-gray-500 uppercase tracking-wider">AI</div>}
            {adv && <div className="text-xs text-green-400 font-bold">{adv}</div>}
          </div>
        </div>

        {timeMs !== undefined && (
          <div className={`font-mono text-lg mb-2 ${isActive ? (isWhite ? 'text-amber-300' : 'text-purple-300') : 'text-gray-600'} ${timeMs < 30000 && isActive ? 'text-red-400 animate-pulse' : ''}`}>
            {formatTime(timeMs)}
          </div>
        )}

        {isActive && (
          <div className="flex items-center gap-1.5 mb-2.5">
            <span className={`w-2 h-2 rounded-full animate-pulse ${isWhite ? 'bg-amber-400' : 'bg-purple-400'}`} />
            <span className="text-[11px] text-gray-400">Playing</span>
          </div>
        )}

        {captured.length > 0 && (
          <div>
            <div className="text-[10px] text-gray-600 uppercase tracking-wider mb-1">Captured</div>
            <div className="flex flex-wrap gap-0.5 leading-none">
              {captured.sort((a, b) => PIECE_VALUES[b.type] - PIECE_VALUES[a.type]).map((p, i) => (
                <span key={i} className="text-base opacity-70 leading-none">{PIECE_SYMBOLS[p.type][capturerColor]}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsPanel({ gameMode, setGameMode, aiDifficulty, setDifficulty, showCoords, toggleCoords, soundEnabled, toggleSound, timerPreset, setTimerPreset, onClose }: {
  gameMode: GameMode; setGameMode: (m: GameMode) => void;
  aiDifficulty: AIDifficulty; setDifficulty: (d: AIDifficulty) => void;
  showCoords: boolean; toggleCoords: () => void;
  soundEnabled: boolean; toggleSound: () => void;
  timerPreset: TimerPreset; setTimerPreset: (p: TimerPreset) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-30 w-80">
      <div className="bg-black/90 backdrop-blur-xl border border-white/12 rounded-2xl p-5 shadow-2xl max-h-[70vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-white font-bold text-sm">Settings</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-lg leading-none">×</button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wider mb-2">Game Mode</div>
            <div className="grid grid-cols-3 gap-1.5">
              {([['pvp', 'vs Player'], ['ai-black', 'vs AI (Black)'], ['ai-white', 'vs AI (White)']] as [GameMode, string][]).map(([m, label]) => (
                <button key={m} onClick={() => setGameMode(m)}
                  className={`text-xs py-2 px-1.5 rounded-lg border transition-all ${gameMode === m ? 'bg-purple-700/60 border-purple-400/50 text-white' : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'}`}
                >{label}</button>
              ))}
            </div>
          </div>

          {gameMode !== 'pvp' && (
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wider mb-2">AI Difficulty</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['easy', 'medium', 'hard'] as AIDifficulty[]).map(d => (
                  <button key={d} onClick={() => setDifficulty(d)}
                    className={`text-xs py-2 rounded-lg border capitalize transition-all ${aiDifficulty === d ? 'bg-blue-700/60 border-blue-400/50 text-white' : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'}`}
                  >{d}</button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wider mb-2">Timer</div>
            <div className="grid grid-cols-5 gap-1.5">
              {(['none', '3+0', '5+0', '10+0', '15+0'] as TimerPreset[]).map(p => (
                <button key={p} onClick={() => setTimerPreset(p)}
                  className={`text-xs py-2 rounded-lg border transition-all ${timerPreset === p ? 'bg-green-700/60 border-green-400/50 text-white' : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'}`}
                >{p === 'none' ? 'Off' : p}</button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Board coordinates</span>
            <ToggleSwitch on={showCoords} onToggle={toggleCoords} />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">Sound effects</span>
            <ToggleSwitch on={soundEnabled} onToggle={toggleSound} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle}
      className={`w-10 h-5 rounded-full border transition-all ${on ? 'bg-purple-600 border-purple-400' : 'bg-gray-800 border-gray-600'}`}
    >
      <span className={`block w-4 h-4 rounded-full bg-white transition-all mx-0.5 ${on ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function PromotionDialog({ color, onSelect }: { color: Color; onSelect: (t: PieceType) => void }) {
  const pieces: PieceType[] = ['queen', 'rook', 'bishop', 'knight'];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-black/95 border border-purple-500/40 rounded-2xl p-6 shadow-2xl">
        <h3 className="text-white font-bold text-center mb-4 text-lg">Promote Pawn</h3>
        <div className="flex gap-4">
          {pieces.map(p => (
            <button
              key={p}
              onClick={() => onSelect(p)}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/5 hover:bg-purple-800/40 border border-white/10 hover:border-purple-400/50 transition-all group"
            >
              <span className="text-4xl group-hover:scale-110 transition-transform">
                {PIECE_SYMBOLS[p][color]}
              </span>
              <span className="text-xs text-gray-400 capitalize">{p}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MoveHistory({ moves, onClose }: { moves: import('@/game/chess-logic').Move[]; onClose: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pairs: { white: import('@/game/chess-logic').Move; black?: import('@/game/chess-logic').Move; num: number }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ white: moves[i], black: moves[i + 1], num: Math.floor(i / 2) + 1 });
  }

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [moves.length]);

  function fmt(move?: import('@/game/chess-logic').Move): string {
    if (!move) return '';
    return move.san || '???';
  }

  return (
    <div className="fixed bottom-16 right-3 z-20 w-56">
      <div className="bg-black/90 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[10px] text-gray-500 uppercase tracking-wider">Move History</span>
          <button onClick={onClose} className="text-gray-600 hover:text-white text-lg leading-none">×</button>
        </div>
        <div ref={scrollRef} className="max-h-64 overflow-y-auto">
          {pairs.length === 0 ? (
            <p className="text-xs text-gray-700 italic">No moves yet</p>
          ) : (
            <div className="space-y-0.5">
              {pairs.map(({ num, white, black }) => (
                <div key={num} className="flex gap-2 text-sm font-mono">
                  <span className="text-gray-700 w-6 shrink-0">{num}.</span>
                  <span className="text-amber-300 w-16">{fmt(white)}</span>
                  <span className="text-purple-300 w-16">{fmt(black)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function GameOverOverlay({ status, winner, onReset }: { status: string; winner: Color | null; onReset: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md">
      <div className="bg-[#0a0618] border border-purple-500/40 rounded-3xl p-10 text-center shadow-2xl max-w-xs mx-4">
        <div className="text-7xl mb-5 animate-bounce">
          {status === 'checkmate' ? (winner === 'white' ? '♔' : '♚') : '🤝'}
        </div>
        <h2 className="text-3xl font-bold text-white mb-2">
          {status === 'checkmate' ? `${winner === 'white' ? 'White' : 'Black'} Wins!` : 'Stalemate'}
        </h2>
        <p className="text-gray-500 text-sm mb-8">
          {status === 'checkmate' ? 'The king has fallen. A new battle awaits.' : 'No legal moves. The game is a draw.'}
        </p>
        <button
          onClick={onReset}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold px-10 py-3 rounded-xl transition-all text-base shadow-lg shadow-purple-900/50 hover:scale-105"
        >
          Play Again
        </button>
      </div>
    </div>
  );
}
