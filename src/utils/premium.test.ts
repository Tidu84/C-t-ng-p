import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isFeatureLocked,
  requiredTierForBoardTheme,
  requiredTierForDifficulty,
  requiredTierForPieceTheme,
  requiredTierForScene,
  requiredTierForThemeSet,
  requiredTierForViewMode,
  resolvePlanTier,
} from './premium';

test('3-tier matrix locks and unlocks difficulty, sets, scenes, and 3D views accurately', () => {
  const free = { supported: true, tier: 'free' as const };
  const standard = { supported: true, tier: 'standard' as const };
  const king = { supported: true, tier: 'king' as const };

  // Difficulty: Free = easy; Standard = easy + medium; King = all (+ hard)
  assert.equal(isFeatureLocked(free, requiredTierForDifficulty('easy')), false);
  assert.equal(isFeatureLocked(free, requiredTierForDifficulty('medium')), true);
  assert.equal(isFeatureLocked(free, requiredTierForDifficulty('hard')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForDifficulty('medium')), false);
  assert.equal(isFeatureLocked(standard, requiredTierForDifficulty('hard')), true);
  assert.equal(isFeatureLocked(king, requiredTierForDifficulty('hard')), false);

  // Chess sets: Free = giang_ho (Wood); Standard = + quan_nuoc (Ivory), ky_vien (Silver); King = + thuc_chien (Gold), cung_dinh (Diamond)
  assert.equal(isFeatureLocked(free, requiredTierForThemeSet('giang_ho')), false);
  assert.equal(isFeatureLocked(free, requiredTierForThemeSet('quan_nuoc')), true);
  assert.equal(isFeatureLocked(free, requiredTierForThemeSet('ky_vien')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForThemeSet('quan_nuoc')), false);
  assert.equal(isFeatureLocked(standard, requiredTierForThemeSet('ky_vien')), false);
  assert.equal(isFeatureLocked(standard, requiredTierForThemeSet('thuc_chien')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForThemeSet('cung_dinh')), true);
  assert.equal(isFeatureLocked(king, requiredTierForThemeSet('thuc_chien')), false);
  assert.equal(isFeatureLocked(king, requiredTierForThemeSet('cung_dinh')), false);

  // Individual board/piece themes cannot bypass set tier locks
  assert.equal(isFeatureLocked(free, requiredTierForBoardTheme('giang_ho')), false);
  assert.equal(isFeatureLocked(free, requiredTierForPieceTheme('giang_ho')), false);
  assert.equal(isFeatureLocked(free, requiredTierForBoardTheme('sa_ban')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForBoardTheme('ngoc_bich')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForPieceTheme('gom_su')), true);
  assert.equal(isFeatureLocked(king, requiredTierForPieceTheme('gom_su')), false);

  // Scenes: Free = tra_da; Standard = + ca_phe, go_tram; King = + hoa_vien, dau_truong, cathedral
  assert.equal(isFeatureLocked(free, requiredTierForScene('tra_da')), false);
  assert.equal(isFeatureLocked(free, requiredTierForScene('ca_phe')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForScene('ca_phe')), false);
  assert.equal(isFeatureLocked(standard, requiredTierForScene('go_tram')), false);
  assert.equal(isFeatureLocked(standard, requiredTierForScene('hoa_vien')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForScene('dau_truong')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForScene('cathedral')), true);
  assert.equal(isFeatureLocked(king, requiredTierForScene('dau_truong')), false);
  assert.equal(isFeatureLocked(king, requiredTierForScene('cathedral')), false);

  // View modes: Free = 2D only; Standard & King = 2D + 3D + 4D
  assert.equal(isFeatureLocked(free, requiredTierForViewMode('2D')), false);
  assert.equal(isFeatureLocked(free, requiredTierForViewMode('3D')), true);
  assert.equal(isFeatureLocked(free, requiredTierForViewMode('4D')), true);
  assert.equal(isFeatureLocked(standard, requiredTierForViewMode('3D')), false);
  assert.equal(isFeatureLocked(standard, requiredTierForViewMode('4D')), false);

  // BasePlanId resolution
  assert.equal(resolvePlanTier({ basePlanId: 'tieu-chuan-thang' }), 'standard');
  assert.equal(resolvePlanTier({ basePlanId: 'tieu-chuan-nam' }), 'standard');
  assert.equal(resolvePlanTier({ basePlanId: 'ky-vuong-thang' }), 'king');
  assert.equal(resolvePlanTier({ basePlanId: 'ky-vuong-nam' }), 'king');
});
