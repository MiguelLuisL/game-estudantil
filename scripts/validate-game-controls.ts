import { LANGUAGES, TRANSLATIONS } from '../src/i18n/translations';
import type { Language } from '../src/types/game';
import { readFile } from 'node:fs/promises';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const endingNames: Record<Language, Record<string, string>> = {
  'pt-PT': {
    open_main_gate_selfish: 'Amanhecer Libertador',
    open_main_gate_sacrifice: 'Juramento de Diamante',
    open_main_gate_truth: 'A Verdade da Fundação',
    open_rooftop: 'Ecos no Telhado',
    open_crimson_pact: 'Pacto das Sombras',
  },
  'pt-BR': {
    open_main_gate_selfish: 'Amanhecer Libertador',
    open_main_gate_sacrifice: 'Juramento de Diamante',
    open_main_gate_truth: 'A Verdade da Fundação',
    open_rooftop: 'Ecos no Telhado',
    open_crimson_pact: 'Pacto das Sombras',
  },
  es: {
    open_main_gate_selfish: 'Amanecer Libertador',
    open_main_gate_sacrifice: 'Juramento de Diamante',
    open_main_gate_truth: 'La Verdad de la Fundación',
    open_rooftop: 'Ecos en la Azotea',
    open_crimson_pact: 'Pacto de las Sombras',
  },
  fr: {
    open_main_gate_selfish: 'Aube Libératrice',
    open_main_gate_sacrifice: 'Serment de Diamant',
    open_main_gate_truth: 'La Vérité de la Fondation',
    open_rooftop: 'Échos sur le Toit',
    open_crimson_pact: 'Pacte des Ombres',
  },
  en: {
    open_main_gate_selfish: 'Liberating Dawn',
    open_main_gate_sacrifice: 'Diamond Oath',
    open_main_gate_truth: 'Truth of the Foundation',
    open_rooftop: 'Echoes on the Roof',
    open_crimson_pact: 'Pact of Shadows',
  },
  it: {
    open_main_gate_selfish: 'Alba Liberatrice',
    open_main_gate_sacrifice: 'Giuramento di Diamante',
    open_main_gate_truth: 'La Verità della Fondazione',
    open_rooftop: 'Echi sul Tetto',
    open_crimson_pact: 'Patto delle Ombre',
  },
  'zh-CN': {
    open_main_gate_selfish: '破晓重生',
    open_main_gate_sacrifice: '钻石誓言',
    open_main_gate_truth: '创校真相',
    open_rooftop: '天台回响',
    open_crimson_pact: '暗影契约',
  },
};

const endingCategorySpoilers = [
  /\b(?:final(?:e)?|ending|fin(?:ale)?)\s+(?:secreto|secrète|secret|alternativo|alternativa|alternative|surviviente|survivant|survivor)\b/i,
  /(?:隐藏结局|分支结局|生还结局)/,
];

for (const { code } of LANGUAGES) {
  const choices = TRANSLATIONS[code].choices;
  for (const [choiceId, endingName] of Object.entries(endingNames[code])) {
    const label = choices[choiceId];
    assert(label.includes(endingName), `${code}.${choiceId} must retain the ending name "${endingName}".`);
    assert(
      !endingCategorySpoilers.some((pattern) => pattern.test(label)),
      `${code}.${choiceId} must not disclose the ending category.`,
    );
  }
}

const viewport = await readFile(new URL('../src/components/GameViewport.tsx', import.meta.url), 'utf8');
const keyboardShortcutStart = viewport.indexOf("k === 't'");
const keyboardShortcutEnd = viewport.indexOf('if (pausedRef.current || dialogueOpenRef.current || modalOpenRef.current)', keyboardShortcutStart);
assert(keyboardShortcutStart >= 0 && keyboardShortcutEnd > keyboardShortcutStart, 'The T shortcut must have a dedicated handler.');
const keyboardShortcut = viewport.slice(keyboardShortcutStart, keyboardShortcutEnd);
assert(keyboardShortcut.includes('!e.repeat'), 'Holding T must not repeatedly toggle the smartphone.');
assert(keyboardShortcut.includes("hasItem('cheat_smartphone')"), 'T must only work after the smartphone is unlocked.');
assert(keyboardShortcut.includes('setSmartphoneOpen((o) => !o)'), 'T must open and close the smartphone.');
assert(!/k === 'p'\s*&&\s*hasItem\('cheat_smartphone'\)/.test(viewport), 'The old P smartphone shortcut should be removed.');

const selectStart = viewport.indexOf('// Select (button 8)');
const xStart = viewport.indexOf('// X (button 2)', selectStart);
assert(selectStart >= 0 && xStart > selectStart, 'Gamepad Select must have its own smartphone handler.');
const selectShortcut = viewport.slice(selectStart, xStart);
assert(selectShortcut.includes('checkBtn([8]'), 'Gamepad button 8 (Select) must toggle the smartphone.');
assert(selectShortcut.includes("hasItem('cheat_smartphone')"), 'Select must only work after the smartphone is unlocked.');
assert(selectShortcut.includes('setSmartphoneOpen((o) => !o)'), 'Select must open and close the smartphone.');
const pauseStart = viewport.indexOf('// Configurable Pause button (or Start 9 / Android OTG 7)', xStart);
assert(pauseStart > xStart, 'The gamepad shortcut block must remain well-formed.');
assert(!viewport.slice(xStart, pauseStart).includes('setSmartphoneOpen'), 'X must no longer be the smartphone shortcut.');
assert(viewport.includes("settings.controlMode === 'gamepad' ? 'Select' : 'T'"), 'The unlocked HUD button must show the correct shortcut.');

assert(viewport.includes("'relative w-full h-[100dvh]"), 'The game stage must use the full dynamic viewport height.');
assert(viewport.includes("style={{ width: '100%', height: '100%' }}"), 'The game stage must fill the available width and height.');
assert(!viewport.includes('useAspectFitBox') && !viewport.includes('stageBox16x9'), 'The game stage must not be letterboxed to a fixed 16:9 ratio.');

console.log('Validated localized ending names, spoiler-free choice labels, T/Select smartphone shortcuts, and full-viewport game sizing.');
