import { readFile } from 'node:fs/promises';
import { LANGUAGES, TRANSLATIONS } from '../src/i18n/translations';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

for (const { code } of LANGUAGES) {
  assert(TRANSLATIONS[code].hudSmartphone.trim().length > 0, `${code} needs a translated smartphone label.`);
  assert(TRANSLATIONS[code].hudSprint.trim().length > 0, `${code} needs a translated sprint label.`);
}

const sourceFiles = await Promise.all([
  readFile(new URL('../src/App.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/components/TouchControls.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/components/GameViewport.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../src/index.css', import.meta.url), 'utf8'),
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../vite-download-plugin.ts', import.meta.url), 'utf8'),
]);
const [app, controls, viewport, styles, mainHtml, offlineBuilder] = sourceFiles.map((source) =>
  source.replace(/\r\n/g, '\n'),
);

assert(mainHtml.includes('<html lang="pt-PT">'), 'The primary document needs the correct default Portuguese locale.');
assert(offlineBuilder.includes('<html lang="pt-PT">'), 'The offline test build needs the correct default Portuguese locale.');
assert(app.includes('document.documentElement.lang = settings.language'), 'The document language must follow the selected game language.');
assert(controls.includes('aria-label={t.hudSmartphone}'), 'The smartphone touch button needs a localized accessible name.');
assert(controls.includes('aria-label={t.hudSprint}') && controls.includes('aria-pressed={isSprinting}'), 'Sprint must expose its localized label and pressed state.');
assert(app.includes('role="dialog"') && app.includes('aria-modal="true"') && app.includes('aria-labelledby="control-bindings-title"'), 'The control bindings modal needs dialog semantics.');
assert(app.includes("navKey: 'controls-bindings'") && app.includes("data-gp-item=\"true\"\n                        aria-pressed={capGp}"), 'Control bindings must be navigable with a gamepad and expose capture state.');
assert(styles.includes(':focus-visible') && styles.includes('#fbbf24'), 'Keyboard focus needs a visible high-contrast indicator.');
assert(styles.includes('@media (prefers-reduced-motion: reduce)'), 'CSS motion must honor the reduced-motion preference.');
assert(viewport.includes('usePrefersReducedMotion') && viewport.includes('!prefersReducedMotion'), 'Gameplay camera shake must respect the reduced-motion preference.');

console.log('Validated translated touch labels, selected document language, keyboard/gamepad modal accessibility, focus visibility, and reduced motion.');
