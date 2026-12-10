import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RpgDuelHero } from '../src/components/RpgDuelHero';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const sharedProps = {
  playerName: 'Alex',
  guarding: false,
  healing: false,
  enemyHit: false,
};
const boySvg = renderToStaticMarkup(
  createElement(RpgDuelHero, { ...sharedProps, gender: 'male' }),
);
const girlSvg = renderToStaticMarkup(
  createElement(RpgDuelHero, { ...sharedProps, gender: 'female' }),
);

assert(boySvg.includes('data-hero-style="boy"'), 'The male profile must render the boy hero sprite.');
assert(boySvg.includes('data-hero-feature="short-hair"'), 'The boy sprite must have its short-hair silhouette.');
assert(boySvg.includes('data-hero-feature="belt-and-tunic"'), 'The boy sprite must retain its distinct tunic and belt.');
assert(!boySvg.includes('data-hero-feature="braided-ponytail"'), 'The boy sprite must not render the girl braid.');
assert(!boySvg.includes('data-hero-feature="split-tabard"'), 'The boy sprite must not render the girl tabard.');

assert(girlSvg.includes('data-hero-style="girl"'), 'The female profile must render the girl hero sprite.');
assert(girlSvg.includes('data-hero-feature="long-hair"'), 'The girl sprite must have long hair behind the armor.');
assert(girlSvg.includes('data-hero-feature="braided-ponytail"'), 'The girl sprite must have its braid and hair ribbon.');
assert(girlSvg.includes('data-hero-feature="split-tabard"'), 'The girl sprite must have its fitted split-tabard armor.');
assert(!girlSvg.includes('data-hero-feature="short-hair"'), 'The girl sprite must not render the boy haircut.');
assert(boySvg !== girlSvg, 'Male and female profile renders must not be visually identical.');

const viewport = await readFile(new URL('../src/components/GameViewport.tsx', import.meta.url), 'utf8');
const duelStart = viewport.indexOf('{es5RpgBattleOpen && (');
const duelEnd = viewport.indexOf('{/* DLC 3 (Jogo Final / Saw) — Timed Trap Puzzle Trial */}', duelStart);
assert(duelStart >= 0 && duelEnd > duelStart, 'The A Mudança RPG duel must have a dedicated render block.');
const duelMount = viewport.slice(duelStart, duelEnd);
assert(duelMount.includes('<RpgDuelModal'), 'The extra-story duel must use the Final Fantasy-style RPG modal.');
assert(duelMount.includes('gender={profile.gender}'), 'The selected profile gender must reach the duel.');
assert(duelMount.includes('playerName={profile.name}'), 'The selected player name must reach the duel.');
assert(duelMount.includes('onVictory={() => {'), 'The duel must keep its victory callback.');
assert(duelMount.includes('onDefeat={() => {'), 'The duel must keep its defeat callback.');
assert(duelMount.includes("setEs5RpgBattleOpen(false)"), 'The RPG modal must close on its result callbacks.');

const encounterStart = viewport.indexOf("// Extra Story Ch. 4: approaching Yumo's spirit on Floor 2");
assert(encounterStart >= 0, 'A Mudança must retain its Yumo encounter that starts the duel.');
const encounter = viewport.slice(encounterStart, encounterStart + 1400);
assert(encounter.includes("extraChapter === 'extra_the_move'"), 'The duel encounter must belong to A Mudança.');
assert(encounter.includes("sim.unlockedFlags.add('es5_duel_modal_pending')"), 'The encounter must schedule the RPG duel.');
assert(viewport.includes("if (sim.unlockedFlags.has('es5_duel_modal_pending'))"), 'The scheduled A Mudança encounter must open the RPG duel.');
assert(viewport.includes('setEs5RpgBattleOpen(true)'), 'The scheduled encounter must open the duel modal.');

console.log('RPG duel validated: A Mudança opens the duel, the selected profile reaches it, and male/female profiles render distinct heroes.');
