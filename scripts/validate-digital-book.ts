import { isDigitalBookUnlocked } from '../src/game/achievements';
import { DLC_CHAPTERS } from '../src/i18n/dlcTranslations';
import { EXTRA_CHAPTERS } from '../src/i18n/extraTranslations';
import { SavedProgress } from '../src/types/game';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const completeMainOnly: SavedProgress = {
  unlockedEndings: [],
  bestTimeSeconds: null,
  gamesPlayed: 1,
  unlockedAchievements: [
    'story_f2_rescue', 'story_seals_3', 'story_knight_sword', 'story_past_1984',
    'story_altar_purified', 'story_all_endings', 'secret_first', 'secret_lower_wings',
    'secret_upper_wings', 'secret_all_11', 'secret_fountain_chamber',
    'secret_not_for_weak', 'secret_easy_mystery', 'secret_rainbow_book',
  ],
};

assert(!isDigitalBookUnlocked({ ...completeMainOnly, completedExtras: EXTRA_CHAPTERS.slice(0, -1).map((chapter) => chapter.id), completedDlcs: DLC_CHAPTERS.map((chapter) => chapter.id) }), 'book unlocked before all extra chapters');
assert(!isDigitalBookUnlocked({ ...completeMainOnly, completedExtras: EXTRA_CHAPTERS.map((chapter) => chapter.id), completedDlcs: DLC_CHAPTERS.slice(0, -1).map((chapter) => chapter.id) }), 'book unlocked before all DLC chapters');
assert(!isDigitalBookUnlocked({ ...completeMainOnly, unlockedAchievements: [], completedExtras: EXTRA_CHAPTERS.map((chapter) => chapter.id), completedDlcs: DLC_CHAPTERS.map((chapter) => chapter.id) }), 'book unlocked before 100% main story');
assert(isDigitalBookUnlocked({ ...completeMainOnly, completedExtras: EXTRA_CHAPTERS.map((chapter) => chapter.id), completedDlcs: DLC_CHAPTERS.map((chapter) => chapter.id) }), 'book did not unlock after every campaign was completed');

console.log(`Digital book gate validated: all base achievements, ${EXTRA_CHAPTERS.length} extra chapters, and ${DLC_CHAPTERS.length} DLC chapters are required.`);
