/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AI_PROFILES } from '../utils/aiProfiles';
import {
  History,
  X,
  Play,
  Trash2,
  Calendar,
  Download,
  Upload,
} from 'lucide-react';
import { Piece, SavedMatch } from '../types';
import { ReplayView } from './ReplayView';

interface MatchHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedMatches: SavedMatch[];
  onDeleteMatch: (id: string) => void;
  activeReplayMatch?: SavedMatch | null;
  onExportBackup?: () => void;
  onImportBackup?: (file: File) => void;
}

export const MatchHistoryModal: React.FC<MatchHistoryModalProps> = ({
  isOpen,
  onClose,
  savedMatches,
  onDeleteMatch,
  activeReplayMatch,
  onExportBackup,
  onImportBackup,
}) => {
  const importInputRef = React.useRef<HTMLInputElement>(null);
  const [selectedMatch, setSelectedMatch] = useState<SavedMatch | null>(null);
  const [startAtEnd, setStartAtEnd] = useState(true);

  // When activeReplayMatch is passed, open replay directly at the first move
  useEffect(() => {
    if (isOpen && activeReplayMatch) {
      setSelectedMatch(activeReplayMatch);
      setStartAtEnd(false);
    }
  }, [isOpen, activeReplayMatch]);

  if (!isOpen) return null;

  if (selectedMatch) {
    return (
      <ReplayView
        match={selectedMatch}
        startAtEnd={startAtEnd}
        onBack={() => setSelectedMatch(null)}
        onClose={onClose}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 animate-fade-in">
      <div className="bg-[#18181c] border border-amber-500/50 rounded-2xl max-w-4xl w-full max-h-[92dvh] shadow-2xl relative overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:px-6 border-b border-white/10 bg-[#121214]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/40">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-stone-100">
                Lịch Sử Các Ván Đấu Đã Lưu
              </h3>
              <p className="text-[11px] text-stone-400">
                {`Tổng cộng ${savedMatches.length} ván đấu đã lưu trữ`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onExportBackup && (
              <button
                onClick={onExportBackup}
                className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold border border-white/10 transition-colors flex items-center gap-1.5"
                title="Xuất lịch sử, hồ sơ và cài đặt ra một file để chuyển sang máy khác"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất file</span>
              </button>
            )}
            {onImportBackup && (
              <>
                <button
                  onClick={() => importInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold border border-white/10 transition-colors flex items-center gap-1.5"
                  title="Nhập file sao lưu từ máy cũ (không xóa dữ liệu đang có)"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Nhập file</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) onImportBackup(file);
                  }}
                />
              </>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-white/10 text-stone-400 hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {!selectedMatch ? (
            // List of Saved Matches
            savedMatches.length === 0 ? (
              <div className="py-16 text-center text-stone-400 flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-stone-900 border border-white/10 flex items-center justify-center text-3xl">
                  📜
                </div>
                <p className="text-sm font-semibold text-stone-300">
                  Chưa có ván đấu nào được lưu lại
                </p>
                <p className="text-xs text-stone-500 max-w-sm">
                  Mỗi ván kết thúc sẽ tự động được lưu ở đây để anh xem lại từng nước. Đổi máy thì dùng &quot;Xuất file&quot; ở máy cũ và &quot;Nhập file&quot; ở máy mới.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {savedMatches.map((m) => {
                  const isRedWin = m.winner === 'red';
                  const isDraw = m.winner === 'draw';
                  return (
                    <div
                      key={m.id}
                      className="bg-[#121214] border border-white/10 hover:border-amber-500/40 rounded-xl p-4 flex flex-col justify-between transition-all group shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-full bg-stone-800 border border-amber-500/30 flex items-center justify-center text-xl overflow-hidden shrink-0">
                            {m.playerAvatar.startsWith('data:') ? (
                              <img
                                src={m.playerAvatar}
                                alt="avatar"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>{m.playerAvatar}</span>
                            )}
                          </div>

                          <div>
                            <span className="font-bold text-sm text-stone-200 block truncate max-w-[140px]">
                              {m.playerName}
                            </span>
                            <span className="text-[10px] text-stone-400 flex items-center gap-1 font-mono-code">
                              <Calendar className="w-3 h-3 text-stone-500" />
                              {m.dateStr}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider block ${
                              isDraw
                                ? 'bg-stone-800 text-stone-300'
                                : isRedWin
                                ? 'bg-red-950/80 text-red-300 border border-red-800/50'
                                : 'bg-stone-800 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {isDraw ? 'Hòa Cờ' : isRedWin ? 'Đỏ Thắng' : 'Đen Thắng'}
                          </span>
                          <span className="text-[10px] font-mono-code text-stone-400 mt-0.5 block">
                            {m.totalMoves} nước
                          </span>
                        </div>
                      </div>

                      {m.patternName && (
                        <div className="bg-amber-950/20 border-l-2 border-amber-500 px-2.5 py-1 rounded-r mb-3 text-left">
                          <span className="text-xs font-thu-phap text-amber-300 font-bold block">
                            {m.patternName}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-white/5">
                        <span className="text-[11px] text-stone-400 font-mono-code">
                          {m.gameMode === 'ai'
                            ? `Đấu Máy (${AI_PROFILES[m.difficulty || 'hard'].name})`
                            : '2 Người Chơi'}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => { setStartAtEnd(true); setSelectedMatch(m); }}
                            className="flex items-center gap-1 px-3 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-stone-950 border border-amber-500/40 text-xs font-bold transition-colors"
                          >
                            <Play className="w-3 h-3" />
                            <span>Xem Lại</span>
                          </button>

                          <button
                            onClick={() => onDeleteMatch(m.id)}
                            className="p-1.5 rounded hover:bg-red-950/50 text-stone-500 hover:text-red-400 transition-colors"
                            title="Xóa ván này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
};
