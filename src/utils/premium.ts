import { useSyncExternalStore } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import type { AiDifficulty, BackgroundScene3D, BoardTheme, ChessThemeSetId, PieceTheme, VenueType } from '../types';

export type SubscriptionTier = 'free' | 'standard' | 'king';
export type PaidSubscriptionTier = 'standard' | 'king';

export const TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  standard: 1,
  king: 2,
};

export const TIER_LABELS: Record<SubscriptionTier, string> = {
  free: 'Cờ gà',
  standard: 'Kỳ thủ',
  king: 'Kỳ vương',
};

/** Mô tả ngắn đi kèm tên gói */
export const TIER_DESCRIPTIONS: Record<SubscriptionTier, string> = {
  free: 'miễn phí',
  standard: 'tiêu chuẩn',
  king: 'mở tất cả',
};

export const TIER_ICONS: Record<SubscriptionTier, string> = {
  free: '🐔',
  standard: '⭐',
  king: '👑',
};

/** Màu nhãn gói: Cờ gà / Kỳ thủ / Kỳ vương */
export const TIER_BADGE_CLASSES: Record<SubscriptionTier, string> = {
  free: 'bg-stone-800 text-stone-200 border-white/20',
  standard: 'bg-sky-950/80 text-sky-200 border-sky-400/60',
  king: 'bg-amber-500/20 text-amber-200 border-amber-400/70',
};

export interface PremiumStatus {
  active: boolean;
  tier: SubscriptionTier;
  testMode: boolean;
  configured: boolean;
  loaded: boolean;
  supported: boolean;
}

export interface PremiumPlan {
  basePlanId: string;
  tier?: PaidSubscriptionTier;
  period: 'P1M' | 'P1Y';
  price: string;
  hasFreeTrial?: boolean;
}

export function resolvePlanTier(plan: Pick<PremiumPlan, 'basePlanId' | 'tier'>): PaidSubscriptionTier {
  if (plan.tier === 'standard' || plan.tier === 'king') return plan.tier;
  const id = (plan.basePlanId || '').toLowerCase();
  if (id.startsWith('tieu-chuan') || id.startsWith('tieuchuan') || id.startsWith('standard')) return 'standard';
  return 'king';
}

export function hasRequiredTier(currentTier: SubscriptionTier, requiredTier: SubscriptionTier): boolean {
  return TIER_RANK[currentTier] >= TIER_RANK[requiredTier];
}

export function isFeatureLocked(premium: Pick<PremiumStatus, 'supported' | 'tier'>, requiredTier: SubscriptionTier): boolean {
  if (requiredTier === 'free') return false;
  if (!premium.supported) return false;
  return !hasRequiredTier(premium.tier, requiredTier);
}

/** Gói 1 Cờ gà: Người thường; Gói 2 Kỳ thủ: + Ham chơi; Gói 3 Kỳ vương: + Lão quái */
export function requiredTierForDifficulty(level: AiDifficulty): SubscriptionTier {
  if (level === 'easy') return 'free';
  if (level === 'medium') return 'standard';
  return 'king';
}

/** Gói 1 Cờ gà: Gỗ óc chó (giang_ho); Gói 2 Kỳ thủ: + Ngà (quan_nuoc), Bạc (ky_vien); Gói 3 Kỳ vương: + Vàng (thuc_chien), Kim cương (cung_dinh) */
export function requiredTierForThemeSet(setId: ChessThemeSetId): SubscriptionTier {
  if (setId === 'giang_ho') return 'free';
  if (setId === 'quan_nuoc' || setId === 'ky_vien') return 'standard';
  return 'king';
}

export function requiredTierForBoardTheme(theme: BoardTheme): SubscriptionTier {
  if (theme === 'giang_ho') return 'free';
  if (theme === 'ngoc_bich' || theme === 'go_do' || theme === 'go_moc') return 'king';
  return 'standard';
}

export function requiredTierForPieceTheme(theme: PieceTheme): SubscriptionTier {
  if (theme === 'giang_ho') return 'free';
  if (theme === 'dong_co' || theme === 'gom_su' || theme === 'thach_anh') return 'king';
  return 'standard';
}

/** Gói 1 Cờ gà: Quán Trà Đá; Gói 2 Kỳ thủ: + Quán Cà Phê, Gỗ Trầm; Gói 3 Kỳ vương: + Hoa Viên, Đấu Trường Kỳ Vương, Thánh Địa Gothic */
export function requiredTierForScene(scene: BackgroundScene3D): SubscriptionTier {
  if (scene === 'tra_da') return 'free';
  if (scene === 'ca_phe' || scene === 'go_tram') return 'standard';
  return 'king';
}

export function requiredTierForVenue(venue: VenueType): SubscriptionTier {
  if (venue === 'via_he') return 'free';
  if (venue === 'co_phui') return 'standard';
  return 'king';
}

/** Gói 1: chỉ 2D; Gói 2 trở lên: mở 3D & 4D */
export function requiredTierForViewMode(mode: '2D' | '3D' | '4D'): SubscriptionTier {
  return mode === '2D' ? 'free' : 'standard';
}

interface BillingApi {
  getStatus(): Promise<Partial<PremiumStatus>>;
  setTestTier(input: { tier: SubscriptionTier }): Promise<Partial<PremiumStatus>>;
  catalog(): Promise<Partial<PremiumStatus> & { plans: PremiumPlan[] }>;
  restore(): Promise<Partial<PremiumStatus>>;
  purchase(input: { basePlanId: string }): Promise<{ started: boolean }>;
  addListener(name: string, listener: (event: any) => void): Promise<{ remove(): Promise<void> }>;
}

const billing = registerPlugin<BillingApi>('PremiumBilling');
/** Có Google Play Billing thật (app Android) */
const nativeBilling = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
/** Chạy trên trình duyệt: không có thanh toán, cho đổi thử gói để xem khóa/mở. Trong Node test không có window nên tắt. */
const webTest = !nativeBilling && typeof window !== 'undefined';
const supported = nativeBilling || webTest;
const WEB_TEST_TIER_KEY = 'co_up_web_test_tier';

function readWebTestTier(): SubscriptionTier {
  if (!webTest) return 'free';
  try {
    const saved = window.localStorage.getItem(WEB_TEST_TIER_KEY);
    return saved === 'standard' || saved === 'king' ? saved : 'free';
  } catch {
    return 'free';
  }
}

const initialWebTier = readWebTestTier();
let status: PremiumStatus = webTest
  ? { active: initialWebTier !== 'free', tier: initialWebTier, testMode: true, configured: false, loaded: true, supported }
  : { active: false, tier: 'free', testMode: false, configured: false, loaded: !supported, supported };
const listeners = new Set<() => void>();
let initialized = false;

function normalizeStatus(next: Partial<PremiumStatus>): PremiumStatus {
  const merged = { ...status, ...next, loaded: true, supported };
  let tier: SubscriptionTier = merged.tier === 'standard' || merged.tier === 'king' ? merged.tier : merged.active ? 'king' : 'free';
  if (!merged.active && next.active === false) tier = 'free';
  return { ...merged, tier, active: tier !== 'free' };
}

function update(next: Partial<PremiumStatus>) {
  status = normalizeStatus(next);
  listeners.forEach((listener) => listener());
}

export async function refreshPremium() {
  if (!nativeBilling) return;
  try {
    const next = await billing.getStatus();
    update(next);
    if (next.configured) update(await billing.restore());
  } catch {
    update({});
  }
}

function initialize() {
  if (initialized || !nativeBilling) return;
  initialized = true;
  void billing.addListener('entitlementChanged', update).catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void refreshPremium();
  });
  void refreshPremium();
}

export function usePremium() {
  initialize();
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => status,
    () => status
  );
}

export async function loadPremiumPlans() {
  if (!nativeBilling) return [];
  const result = await billing.catalog();
  update(result);
  return result.plans || [];
}

export async function restorePremium() {
  if (!nativeBilling) return status;
  const next = await billing.restore();
  update(next);
  return normalizeStatus(next);
}

export async function setTestPremiumTier(tier: SubscriptionTier) {
  if (!supported || !status.testMode) return status;
  if (webTest) {
    try {
      window.localStorage.setItem(WEB_TEST_TIER_KEY, tier);
    } catch {
      /* trình duyệt chặn lưu thì chỉ đổi trong phiên này */
    }
    update({ tier, active: tier !== 'free', testMode: true });
    return status;
  }
  const next = await billing.setTestTier({ tier });
  update(next);
  return normalizeStatus(next);
}

export const purchasePremium = (basePlanId: string) =>
  nativeBilling ? billing.purchase({ basePlanId }) : Promise.reject(new Error('Chỉ đăng ký được trong app Android'));
export const onPurchaseEvent = (event: string, listener: (data: any) => void) =>
  nativeBilling ? billing.addListener(event, listener) : Promise.resolve({ remove: async () => {} });
