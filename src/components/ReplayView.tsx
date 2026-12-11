import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Pause, Play, X } from 'lucide-react';
import { Piece, SavedMatch } from '../types';
import { AI_PROFILES } from '../utils/aiProfiles';
import { ROLE_VI_NAMES } from '../utils/chessRules';
import { ChessBoard } from './ChessBoard';

interface ReplayViewProps {
  match: SavedMatch;
  startAtEnd: boolean;
  onBack: () => void;
  onClose: () => void;
}

// Full-screen replay that fits one phone screen: header, flat 2D board, current move,
// slider and controls. No 3D, blur or looping effects, so nothing flickers while stepping.
export const ReplayView: React.FC<ReplayViewProps> = ({ match, startAtEnd, onBack, onClose }) => {
  const total = match.moves.length;
  const [step, setStep] = useState(startAtEnd ? total : 0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStep(startAtEnd ? match.moves.length : 0);
    setPlaying(false);
  }, [match, startAtEnd]);

  const board = useMemo(() => {
    const b: (Piece | null)[][] = match.initialBoard.map((row) => row.map((p) => (p ? { ...p } : null)));
    for (let i = 0; i < step; i++) {
      const m = match.moves[i];
      const moving = m && b[m.from.y]?.[m.from.x];
      if (!moving) continue;
      b[m.from.y][m.from.x] = null;
      b[m.to.y][m.to.x] = { ...moving, isCovered: false };
    }
    return b;
  }, [match, step]);

  useEffect(() => {
    if (!playing) return;
    if (step >= total) { setPlaying(false); return; }
    const timer = setTimeout(() => setStep((s) => Math.min(total, s + 1)), 1200);
    return () => clearTimeout(timer);
  }, [playing, step, total]);

  const move = step > 0 ? match.moves[step - 1] : null;
  const result = match.winner === 'draw' ? 'Hòa' : match.winner === 'red' ? 'Đỏ thắng' : 'Đen thắng';
  const level = match.gameMode === 'ai' ? AI_PROFILES[match.difficulty || 'hard'].name : '2 người';
  const mover = move ? (move.piece.color === 'red' ? 'Đỏ' : 'Đen') : '';
  const captured = move?.captured
    ? move.captured.wasCoveredWhenCaptured || move.captured.isCovered
      ? 'ăn quân úp'
      : `ăn ${ROLE_VI_NAMES[move.captured.trueRole].red}`
    : '';

  const go = (next: number) => { setPlaying(false); setStep(Math.max(0, Math.min(total, next))); };
  const btn = 'h-11 rounded-lg bg-stone-800 active:bg-stone-700 disabled:opacity-35 text-stone-200 flex items-center justify-center';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#101013] text-stone-200" style={{ height: '100dvh' }}>
      {/* Header: one line of everything about the game */}
      <div className="flex items-center gap-2 px-2 py-1.5 border-b border-white/10 shrink-0">
        <button onClick={onBack} className="h-9 px-2.5 rounded-lg bg-stone-800 text-xs font-semibold text-stone-200 shrink-0" title="Danh sách ván">
          ← Ván
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-sm font-bold text-amber-300 truncate">
            {result} · {level}{match.aiThinkingTime ? ` · ${match.aiThinkingTime}s` : ''}
          </div>
          <div className="text-[11px] text-stone-400 truncate">
            {match.dateStr} · {total} nước{match.patternName ? ` · ${match.patternName}` : ''}
          </div>
        </div>
        <button onClick={onClose} className="h-9 w-9 rounded-lg text-stone-400 flex items-center justify-center shrink-0" title="Đóng">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Board: as large as the screen allows, always flat 2D */}
      <div className="flex-1 min-h-0 flex items-center justify-center px-1 py-1 overflow-hidden">
        <div style={{ width: 'min(100%, calc((100dvh - 190px) * 0.9), 560px)' }}>
          <ChessBoard
            board={board}
            turn={step % 2 === 0 ? 'red' : 'black'}
            selectedPos={null}
            legalMoves={[]}
            lastMove={move}
            isCheck={Boolean(move?.isCheck)}
            flipped={false}
            displayMode="han"
            theme="quan_coc"
            perspective="2d"
            hideToolbar
            isLiteMode
            onSelectSquare={() => {}}
            disabled
          />
        </div>
      </div>

      {/* Current move, slider and controls */}
      <div className="shrink-0 px-3 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#121215]">
        <div className="mx-auto w-full max-w-xl">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-mono-code text-stone-400 shrink-0">Nước {step}/{total}</span>
          <span className="truncate text-right">
            {move ? (
              <>
                <span className={move.piece.color === 'red' ? 'text-red-300' : 'text-sky-300'}>{mover}</span>{' '}
                <span className="font-bold text-amber-300 font-mono-code">{move.notation}</span>
                {captured && <span className="text-stone-300"> · {captured}</span>}
                {move.isCheck && <span className="text-red-400 font-bold"> · Chiếu!</span>}
              </>
            ) : (
              <span className="text-stone-500">Thế cờ ban đầu</span>
            )}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={total}
          value={step}
          onChange={(e) => go(Number(e.target.value))}
          className="w-full accent-amber-500 my-1.5"
          aria-label="Chọn nước đi"
        />
        <div className="grid grid-cols-5 gap-1.5">
          <button className={btn} onClick={() => go(0)} disabled={step === 0} title="Về đầu ván"><ChevronsLeft className="w-5 h-5" /></button>
          <button className={btn} onClick={() => go(step - 1)} disabled={step === 0} title="Nước trước"><ChevronLeft className="w-5 h-5" /></button>
          <button
            className="h-11 rounded-lg bg-amber-500 text-stone-950 font-bold flex items-center justify-center disabled:opacity-35"
            onClick={() => { if (step >= total) setStep(0); setPlaying((p) => !p); }}
            title={playing ? 'Tạm dừng' : 'Tự chạy'}
          >
            {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </button>
          <button className={btn} onClick={() => go(step + 1)} disabled={step >= total} title="Nước sau"><ChevronRight className="w-5 h-5" /></button>
          <button className={btn} onClick={() => go(total)} disabled={step >= total} title="Về cuối ván"><ChevronsRight className="w-5 h-5" /></button>
        </div>
        </div>
      </div>
    </div>
  );
};
