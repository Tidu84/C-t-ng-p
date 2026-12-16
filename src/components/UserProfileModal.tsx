/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  Upload,
  X,
  Camera,
  History,
} from 'lucide-react';
import { PlayerProfile, PlayerStats, getPlayerRank } from '../types';
import { usePremium, TIER_LABELS, TIER_ICONS, TIER_DESCRIPTIONS, TIER_BADGE_CLASSES } from '../utils/premium';

export const DEFAULT_AVATARS = [
  { id: 'cat', emoji: '🐱', label: 'Mèo Kỳ Vương', bg: 'from-amber-500 to-orange-600' },
  { id: 'elder', emoji: '🧓', label: 'Lão Tướng', bg: 'from-stone-600 to-stone-800' },
  { id: 'cool', emoji: '😎', label: 'Cao Thủ Phố', bg: 'from-blue-600 to-indigo-800' },
  { id: 'tea', emoji: '☕', label: 'Bác Ba Quán Cóc', bg: 'from-amber-700 to-yellow-800' },
  { id: 'ninja', emoji: '🥷', label: 'Thích Khách Úp', bg: 'from-zinc-700 to-zinc-950' },
  { id: 'tiger', emoji: '🐯', label: 'Mãnh Hổ Soái', bg: 'from-red-600 to-amber-700' },
  { id: 'panda', emoji: '🐼', label: 'Trúc Lâm Kỳ Hiệp', bg: 'from-emerald-700 to-teal-900' },
  { id: 'dragon', emoji: '🐉', label: 'Hoàng Long', bg: 'from-yellow-600 to-red-800' },
];

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  stats?: PlayerStats;
  onSaveProfile: (profile: PlayerProfile) => void;
  onOpenHistory?: () => void;
  onOpenPremium?: () => void;
}

// Offline app: one player per phone, so the profile is just a name and an avatar kept on the
// device. There is no account, password or login any more.
export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  stats = { wins: 0, losses: 0, draws: 0 },
  onSaveProfile,
  onOpenHistory,
  onOpenPremium,
}) => {
  const premium = usePremium();
  const [name, setName] = useState<string>(profile.name || '');
  const [selectedAvatar, setSelectedAvatar] = useState<string>(profile.avatar || '🐱');
  const [isCustom, setIsCustom] = useState<boolean>(Boolean(profile.isCustomAvatar));
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(profile.name || '');
      setSelectedAvatar(profile.avatar || '🐱');
      setIsCustom(Boolean(profile.isCustomAvatar));
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const rank = getPlayerRank(stats.wins);
  const totalGames = stats.wins + stats.losses + stats.draws;
  const winRate = totalGames > 0 ? Math.round((stats.wins / totalGames) * 100) : 0;

  const save = (patch: Partial<PlayerProfile> = {}) =>
    onSaveProfile({
      name: name.trim() || profile.name || 'Kỳ thủ',
      avatar: selectedAvatar,
      isCustomAvatar: isCustom,
      ...patch,
    });

  // Auto-save on closing via the X button
  const handleClose = () => {
    save();
    onClose();
  };

  // Handle image upload and auto-resize with canvas and immediately auto-save
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const size = Math.min(img.width, img.height);
        const startX = (img.width - size) / 2;
        const startY = (img.height - size) / 2;

        ctx.drawImage(img, startX, startY, size, size, 0, 0, 128, 128);
        const resizedDataUrl = canvas.toDataURL('image/jpeg', 0.85);

        setSelectedAvatar(resizedDataUrl);
        setIsCustom(true);

        save({ avatar: resizedDataUrl, isCustomAvatar: true });
      };
      if (typeof event.target?.result === 'string') {
        img.src = event.target.result;
      }
    };
    reader.readAsDataURL(file);
  };

  // Select default avatar and immediately auto-save
  const handleSelectDefault = (emoji: string) => {
    setSelectedAvatar(emoji);
    setIsCustom(false);

    save({ avatar: emoji, isCustomAvatar: false });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md rounded-2xl bg-gradient-to-b from-stone-900 via-stone-950 to-black border border-amber-500/30 p-5 shadow-[0_0_30px_rgba(245,158,11,0.2)] text-stone-200 overflow-hidden flex flex-col gap-3.5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-amber-300">Hồ Sơ Kỳ Thủ</h2>
              <p className="text-[11px] text-stone-400">Tên, ảnh đại diện và thành tích, lưu ngay trên máy</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
            title="Đóng (tự động lưu hồ sơ)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

          <div className="space-y-3.5 animate-fade-in">
            {/* Current Avatar & Rank Overview */}
            <div className="flex items-center gap-3 bg-stone-900/60 p-3 rounded-xl border border-white/10">
              <div className="relative group">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-amber-400 flex items-center justify-center bg-stone-950 text-3xl shadow-lg shadow-black/60">
                  {isCustom ? (
                    <img src={selectedAvatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span>{selectedAvatar}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 p-1 rounded-full bg-amber-500 hover:bg-amber-400 text-stone-950 shadow-md transition-transform active:scale-90"
                  title="Tải ảnh mới"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${rank.badgeClass}`}>
                    {rank.title}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenPremium}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border active:scale-95 transition-transform ${TIER_BADGE_CLASSES[premium.tier]}`}
                    title="Bấm để xem/đổi gói"
                  >
                    {TIER_ICONS[premium.tier]} Gói {TIER_LABELS[premium.tier]} ({TIER_DESCRIPTIONS[premium.tier]})
                  </button>
                </div>
                <p className="text-[11px] text-stone-400 mt-1 line-clamp-1">{rank.description}</p>
                <div className="flex items-center gap-3 text-xs text-stone-300 mt-1.5 font-medium">
                  <span>
                    Thắng: <strong className="text-emerald-400">{stats.wins}</strong>
                  </span>
                  <span>
                    Hòa: <strong className="text-amber-400">{stats.draws}</strong>
                  </span>
                  <span>
                    Tỷ lệ: <strong className="text-amber-300">{winRate}%</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Input Player Name - Automatically saves on blur and on close */}
            {onOpenHistory && (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onOpenHistory();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-500/20 to-amber-500/15 hover:from-amber-500/25 hover:to-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95"
              >
                <History className="w-4 h-4 text-amber-400" />
                <span>Lịch Sử Thi Đấu</span>
              </button>
            )}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-300">Tên Kỳ Thủ</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => save()}
                maxLength={20}
                placeholder="Nhập tên của bạn"
                className="w-full px-3 py-2 rounded-xl bg-stone-900/90 border border-stone-800 text-sm text-stone-100 placeholder-stone-500 focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            {/* Default Avatars Grid - Automatically saves on click */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-300">Biểu Tượng Đại Diện Có Sẵn</label>
              <div className="grid grid-cols-4 gap-2">
                {DEFAULT_AVATARS.map((av) => {
                  const isCurrent = !isCustom && selectedAvatar === av.emoji;
                  return (
                    <button
                      type="button"
                      key={av.id}
                      onClick={() => handleSelectDefault(av.emoji)}
                      className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all ${
                        isCurrent
                          ? 'border-amber-400 bg-amber-500/20 shadow-md shadow-amber-500/10 scale-105'
                          : 'border-white/10 bg-stone-900/80 hover:border-white/30 hover:bg-stone-800'
                      }`}
                    >
                      <span className="text-2xl mb-1">{av.emoji}</span>
                      <span className="text-[10px] text-stone-300 font-medium truncate w-full text-center">
                        {av.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Upload Custom Image Button - Automatically saves on upload */}
            <div className="flex items-center justify-between bg-stone-900/50 p-2.5 rounded-xl border border-white/10 text-xs">
              <div className="flex items-center gap-2 text-stone-300">
                <Upload className="w-4 h-4 text-amber-400" />
                <span>Ảnh từ điện thoại / máy tính</span>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-300 border border-amber-500/40 font-semibold text-xs transition-colors"
              >
                Chọn tệp ảnh
              </button>
            </div>
          </div>

        {/* Hidden File Input for Custom Avatar */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />
      </div>
    </div>
  );
};
