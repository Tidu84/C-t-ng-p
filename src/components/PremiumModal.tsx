import React, { useEffect, useRef, useState } from 'react';
import {
  hasRequiredTier,
  loadPremiumPlans,
  onPurchaseEvent,
  PaidSubscriptionTier,
  PremiumPlan,
  purchasePremium,
  resolvePlanTier,
  restorePremium,
  setTestPremiumTier,
  SubscriptionTier,
  TIER_LABELS,
  usePremium,
} from '../utils/premium';

export function PremiumModal({
  onClose,
  onUseFree,
  targetTier = 'standard',
}: {
  onClose: () => void;
  onUseFree: () => void;
  targetTier?: PaidSubscriptionTier;
}) {
  const premium = usePremium();
  const initialTierRef = useRef(premium.tier);
  const [plans, setPlans] = useState<PremiumPlan[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let alive = true;
    const handles: Array<{ remove: () => Promise<void> }> = [];
    loadPremiumPlans()
      .then((items) => {
        if (alive) setPlans(items);
      })
      .catch(() => {
        if (alive) setMessage('Chưa tải được gói thuê bao. Anh thử lại sau.');
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    for (const event of ['purchaseCancelled', 'purchaseError', 'purchasePending']) {
      void onPurchaseEvent(event, (data) => {
        if (!alive) return;
        setBusy(false);
        setMessage(
          event === 'purchasePending'
            ? 'Giao dịch đang chờ Google Play xác nhận.'
            : event === 'purchaseCancelled'
            ? 'Anh chưa hoàn tất đăng ký.'
            : data.message || 'Anh thử khôi phục giao dịch.'
        );
      })
        .then((handle) => {
          if (alive) handles.push(handle);
          else void handle.remove();
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
      handles.forEach((handle) => void handle.remove());
    };
  }, []);

  useEffect(() => {
    if (premium.tier !== initialTierRef.current && hasRequiredTier(premium.tier, targetTier)) {
      onClose();
    }
  }, [premium.tier, targetTier, onClose]);

  async function buy(plan: PremiumPlan) {
    setBusy(true);
    setMessage('');
    try {
      await purchasePremium(plan.basePlanId);
      setMessage('Hoàn tất đăng ký trong Google Play.');
    } catch {
      setMessage('Chưa thể đăng ký. Anh thử lại sau.');
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    setBusy(true);
    try {
      const result = await restorePremium();
      setMessage(
        result.active
          ? `Đã khôi phục: Gói ${TIER_LABELS[result.tier]}.`
          : 'Chưa tìm thấy thuê bao đang hoạt động.'
      );
    } catch {
      setMessage('Chưa thể khôi phục. Anh kiểm tra mạng và thử lại.');
    } finally {
      setBusy(false);
    }
  }

  const sortPeriod = (a: PremiumPlan, b: PremiumPlan) => (a.period === 'P1M' && b.period === 'P1Y' ? -1 : a.period === 'P1Y' && b.period === 'P1M' ? 1 : 0);
  const standardPlans = plans.filter((p) => resolvePlanTier(p) === 'standard').sort(sortPeriod);
  const kingPlans = plans.filter((p) => resolvePlanTier(p) === 'king').sort(sortPeriod);
  const isAlreadyStandard = premium.tier === 'standard';
  const tierOrder: PaidSubscriptionTier[] = targetTier === 'king' || isAlreadyStandard ? ['king', 'standard'] : ['standard', 'king'];

  const renderTierCard = (tier: PaidSubscriptionTier) => {
    const isKing = tier === 'king';
    const tierPlans = isKing ? kingPlans : standardPlans;
    const isHighlighted = targetTier === tier || (isKing && isAlreadyStandard);

    if (!isKing && isAlreadyStandard) {
      return (
        <div key="standard" className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-emerald-300">⭐ Gói Kỳ thủ (tiêu chuẩn)</span>
            <span className="text-xs font-bold text-emerald-400">✓ Đang sử dụng</span>
          </div>
          <p className="mt-1 text-xs text-stone-300">
            Đã mở Ham chơi, bàn cờ 3D, bộ cờ Ngà &amp; Bạc, Quán Cà Phê &amp; Gỗ Trầm.
          </p>
        </div>
      );
    }

    return (
      <div
        key={tier}
        className={`rounded-xl border p-4 transition-all ${
          isKing
            ? isHighlighted
              ? 'border-amber-400 bg-gradient-to-b from-amber-500/15 via-stone-900 to-stone-950 ring-1 ring-amber-400/40'
              : 'border-amber-500/50 bg-amber-950/20'
            : isHighlighted
            ? 'border-sky-400/70 bg-sky-950/20 ring-1 ring-sky-400/30'
            : 'border-white/15 bg-stone-900/80'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className={`text-base font-extrabold ${isKing ? 'text-amber-300' : 'text-stone-100'}`}>
            {isKing ? '👑 Gói Kỳ vương' : '⭐ Gói Kỳ thủ'}
          </h3>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              isKing
                ? 'bg-amber-400 text-stone-950'
                : 'bg-stone-800 text-stone-200 border border-white/15'
            }`}
          >
            {isKing ? 'Mở tất cả' : 'Tiêu chuẩn'}
          </span>
        </div>

        <ul className="mt-2.5 space-y-1 text-xs text-stone-300">
          {isKing ? (
            <>
              <li>• Mở đại cao thủ <strong className="text-amber-200">Lão quái</strong> &amp; toàn bộ cấp máy</li>
              <li>• Đủ 5 bộ cờ: thêm <strong className="text-amber-200">🥇 Vàng</strong> &amp; <strong className="text-amber-200">💎 Kim cương</strong></li>
              <li>• Mở hết không gian: <strong className="text-amber-200">Hoa Viên, Đấu Trường Kỳ Vương, Thánh Địa</strong></li>
              <li>• Chế độ bàn cờ <strong className="text-amber-200">3D</strong> &amp; tùy biến tự do</li>
            </>
          ) : (
            <>
              <li>• Mở thêm cấp máy <strong className="text-stone-100">Ham chơi</strong> &amp; chế độ <strong className="text-stone-100">3D</strong></li>
              <li>• Mở thêm 2 bộ cờ: <strong className="text-stone-100">🤍 Ngà</strong> &amp; <strong className="text-stone-100">🥈 Bạc</strong> (tổng 3 bộ)</li>
              <li>• Mở thêm 2 không gian: <strong className="text-stone-100">Quán Cà Phê</strong> &amp; <strong className="text-stone-100">Gỗ Trầm</strong></li>
            </>
          )}
        </ul>

        {isKing && isAlreadyStandard && (
          <p className="mt-2 text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
            Khi nâng lên Gói Kỳ vương, Google Play tự động khấu trừ phần tiền còn lại của Gói Kỳ thủ.
          </p>
        )}

        {tierPlans.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {tierPlans.map((plan) => (
              <button
                key={plan.basePlanId}
                disabled={busy}
                onClick={() => void buy(plan)}
                className={`rounded-lg border px-3 py-2.5 text-left transition-all disabled:opacity-50 ${
                  isKing
                    ? 'border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="text-xs font-bold text-stone-200 flex items-center justify-between">
                  <span>{plan.period === 'P1M' ? 'Theo tháng' : 'Theo năm'}</span>
                  {plan.hasFreeTrial && (
                    <span className="text-[10px] font-bold text-emerald-300">Thử 7 ngày</span>
                  )}
                </div>
                <div className={`mt-0.5 text-sm font-extrabold ${isKing ? 'text-amber-300' : 'text-white'}`}>
                  {plan.price}
                  <span className="text-[11px] font-normal text-stone-300">/{plan.period === 'P1M' ? 'tháng' : 'năm'}</span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          !busy && (
            <p className="mt-2.5 text-xs text-stone-400">
              {isKing
                ? 'Giá niêm yết: 169.000 ₫/tháng · 1.490.000 ₫/năm (Quốc tế: 15,99 / 159,99 USD)'
                : 'Giá niêm yết: 29.000 ₫/tháng · 249.000 ₫/năm (Quốc tế: 2,99 / 29,99 USD)'}
            </p>
          )
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-3 sm:p-4" role="dialog" aria-modal="true" aria-label="Nâng cấp gói chơi">
      <div className="w-full max-w-lg rounded-2xl border border-amber-500/40 bg-stone-950 text-stone-100 p-4 sm:p-5 shadow-2xl max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-amber-300">Mở khóa Cờ Úp</h2>
          <button onClick={onClose} className="text-sm text-stone-400 hover:text-white px-2 py-1">
            ✕
          </button>
        </div>
        <p className="mt-1 text-xs sm:text-sm text-stone-300">
          Gói Cờ gà (miễn phí) gồm cấp Người thường, bộ Gỗ óc chó, Quán Trà Đá và bàn 2D. Chọn gói bên dưới để mở thêm:
        </p>

        {premium.testMode && (
          <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3">
            <div className="text-xs font-bold text-emerald-300">
              🧪 Chuyển thử gói (chỉ có ở bản thử nghiệm APK debug và trên Web):
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {(['free', 'standard', 'king'] as SubscriptionTier[]).map((t) => {
                const active = premium.tier === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      void setTestPremiumTier(t).then(() => {
                        setMessage(`Đang thử nghiệm ở chế độ: ${TIER_LABELS[t]}.`);
                      });
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all ${
                      active
                        ? 'bg-emerald-400 text-stone-950 border-emerald-300 shadow'
                        : 'bg-stone-900 text-stone-200 border-white/15 hover:border-emerald-400/60'
                    }`}
                  >
                    {t === 'free' ? '1. Cờ gà' : t === 'standard' ? '2. Kỳ thủ' : '3. Kỳ vương'}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-3.5 flex flex-col gap-3">
          {tierOrder.map((t) => renderTierCard(t))}
        </div>

        {plans.length > 0 && (
          <p className="mt-3 text-[11px] leading-relaxed text-stone-400">
            Thuê bao tự động gia hạn qua Google Play theo kỳ đã chọn. Anh có thể hủy bất cứ lúc nào trong Google Play; quyền sử dụng vẫn còn tới hết kỳ đã thanh toán.
          </p>
        )}

        {message && (
          <p role="status" className="mt-3 text-xs sm:text-sm text-amber-200 bg-amber-950/50 border border-amber-500/30 rounded-lg px-3 py-2">
            {message}
          </p>
        )}

        <div className="mt-3.5 flex items-center gap-4 text-xs sm:text-sm">
          <button disabled={busy || !premium.configured} onClick={() => void restore()} className="underline text-stone-300 hover:text-white disabled:opacity-40">
            Khôi phục giao dịch
          </button>
          <a className="underline text-stone-300 hover:text-white" href="https://play.google.com/store/account/subscriptions" target="_blank" rel="noreferrer">
            Quản lý thuê bao
          </a>
        </div>

        <button onClick={onUseFree} className="mt-4 w-full rounded-lg bg-amber-500 hover:bg-amber-400 py-2.5 text-sm font-bold text-stone-950 transition-colors">
          {premium.tier === 'king' ? 'Tiếp tục với Gói Kỳ vương' : isAlreadyStandard ? 'Tiếp tục với Gói Kỳ thủ' : 'Tiếp tục dùng Gói Cờ gà (miễn phí)'}
        </button>
      </div>
    </div>
  );
}
