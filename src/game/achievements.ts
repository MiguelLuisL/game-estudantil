import { AchievementId, EndingId, SavedProgress } from '../types/game';

export type AchievementCategory = 'story' | 'secret' | 'dlc';

export interface AchievementDef {
  id: AchievementId;
  category: AchievementCategory;
  isHardest?: boolean;
}

export const ALL_ENDINGS: EndingId[] = ['good', 'neutral', 'bad', 'secret', 'sacrifice'];

export const LOWER_SECRET_IDS = [
  'secret_1',
  'secret_2',
  'secret_3',
  'secret_4',
  'secret_5',
  'secret_6',
  'secret_7',
  'secret_8',
];

export const UPPER_SECRET_IDS = ['secret_9', 'secret_10', 'secret_11'];

export const ALL_11_SECRET_IDS = [...LOWER_SECRET_IDS, ...UPPER_SECRET_IDS];

export const ACHIEVEMENTS: AchievementDef[] = [
  // História Principal (6)
  { id: 'story_f2_rescue', category: 'story' },
  { id: 'story_seals_3', category: 'story' },
  { id: 'story_knight_sword', category: 'story' },
  { id: 'story_past_1984', category: 'story' },
  { id: 'story_altar_purified', category: 'story' },
  { id: 'story_all_endings', category: 'story' },
  // Descobertas Secretas (7)
  { id: 'secret_first', category: 'secret' },
  { id: 'secret_lower_wings', category: 'secret' },
  { id: 'secret_upper_wings', category: 'secret' },
  { id: 'secret_all_11', category: 'secret' },
  { id: 'secret_fountain_chamber', category: 'secret' },
  { id: 'secret_not_for_weak', category: 'secret' },
  { id: 'secret_rainbow_book', category: 'secret', isHardest: true },
  // DLC I: A Maldição da Loira (6)
  { id: 'dlc_ls_clear', category: 'dlc' },
  { id: 'dlc_ls_hard', category: 'dlc' },
  { id: 'dlc_ls_nightmare', category: 'dlc', isHardest: true },
  { id: 'dlc_ls_pistol', category: 'dlc' },
  { id: 'dlc_ls_trap_escape', category: 'dlc' },
  { id: 'dlc_ls_all_secrets', category: 'dlc' },
];

export const BASE_ACHIEVEMENTS = ACHIEVEMENTS.filter((a) => a.category !== 'dlc');
export const TOTAL_ACHIEVEMENTS = BASE_ACHIEVEMENTS.length;

export function isAchievementEarned(id: AchievementId, progress: SavedProgress): boolean {
  const milestones = new Set(progress.storyMilestones ?? []);
  const secrets = new Set(progress.discoveredSecrets ?? []);
  const endings = new Set(progress.unlockedEndings ?? []);
  const completedDlcs = new Set(progress.completedDlcs ?? []);

  switch (id) {
    case 'story_f2_rescue':
      return milestones.has('f2_rescued');
    case 'story_seals_3':
      return milestones.has('seals_3');
    case 'story_knight_sword':
      return milestones.has('secret_knight_chamber');
    case 'story_past_1984':
      return milestones.has('past_5acts_done') && milestones.has('purification_clue');
    case 'story_altar_purified':
      return milestones.has('altar_purified');
    case 'story_all_endings':
      return ALL_ENDINGS.every((e) => endings.has(e));
    case 'secret_first':
      return ALL_11_SECRET_IDS.some((s) => secrets.has(s));
    case 'secret_lower_wings':
      return LOWER_SECRET_IDS.every((s) => secrets.has(s));
    case 'secret_upper_wings':
      return UPPER_SECRET_IDS.every((s) => secrets.has(s));
    case 'secret_all_11':
      return ALL_11_SECRET_IDS.every((s) => secrets.has(s));
    case 'secret_fountain_chamber':
      return secrets.has('infirmary_hidden_code') && secrets.has('f3_fountain_solved');
    case 'secret_not_for_weak':
      return milestones.has('easy_f2_blocked');
    case 'secret_rainbow_book':
      return secrets.has('secret_rainbow');
    case 'dlc_ls_clear':
      return completedDlcs.has('dlc_lake_street');
    case 'dlc_ls_hard':
      return milestones.has('dlc_ls_cleared_hard') || milestones.has('dlc_ls_cleared_nightmare');
    case 'dlc_ls_nightmare':
      return milestones.has('dlc_ls_cleared_nightmare');
    case 'dlc_ls_pistol':
      return milestones.has('dlc_ls_ghost_stunned');
    case 'dlc_ls_trap_escape':
      return milestones.has('dlc_ls_trap_escaped');
    case 'dlc_ls_all_secrets':
      return milestones.has('dlc_ls_all_5_secrets');
    default:
      return false;
  }
}

export function evaluateAchievements(progress: SavedProgress): {
  unlocked: AchievementId[];
  newlyUnlocked: AchievementId[];
  isComplete100: boolean;
} {
  const existing = new Set<AchievementId>(progress.unlockedAchievements ?? []);
  const unlockedSet = new Set<AchievementId>(existing);
  const newlyUnlocked: AchievementId[] = [];

  for (const def of ACHIEVEMENTS) {
    if (!unlockedSet.has(def.id) && isAchievementEarned(def.id, progress)) {
      unlockedSet.add(def.id);
      newlyUnlocked.push(def.id);
    }
  }

  const unlocked = ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).map((a) => a.id);
  const isComplete100 = BASE_ACHIEVEMENTS.every((a) => unlockedSet.has(a.id));

  return { unlocked, newlyUnlocked, isComplete100 };
}

export function getAchievementStats(progress: SavedProgress) {
  const unlocked = new Set<AchievementId>(progress.unlockedAchievements ?? []);
  const secrets = new Set<string>(progress.discoveredSecrets ?? []);
  const storyCount = ACHIEVEMENTS.filter(
    (a) => a.category === 'story' && unlocked.has(a.id)
  ).length;
  const secretCount = ACHIEVEMENTS.filter(
    (a) => a.category === 'secret' && unlocked.has(a.id)
  ).length;
  const dlcCount = ACHIEVEMENTS.filter(
    (a) => a.category === 'dlc' && unlocked.has(a.id)
  ).length;
  const totalUnlocked = storyCount + secretCount;
  const percent = Math.round((totalUnlocked / TOTAL_ACHIEVEMENTS) * 100);
  const passagesFound = ALL_11_SECRET_IDS.filter((s) => secrets.has(s)).length;

  const storyTotal = ACHIEVEMENTS.filter((a) => a.category === 'story').length;
  const secretTotal = ACHIEVEMENTS.filter((a) => a.category === 'secret').length;
  const dlcTotal = ACHIEVEMENTS.filter((a) => a.category === 'dlc').length;

  return {
    totalUnlocked,
    totalCount: TOTAL_ACHIEVEMENTS,
    grandUnlocked: unlocked.size,
    grandCount: ACHIEVEMENTS.length,
    storyCount,
    storyTotal,
    secretCount,
    secretTotal,
    dlcCount,
    dlcTotal,
    endingsCount: progress.unlockedEndings.length,
    passagesFound,
    hasRainbowBook: unlocked.has('secret_rainbow_book'),
    percent,
    is100: totalUnlocked >= TOTAL_ACHIEVEMENTS,
  };
}
