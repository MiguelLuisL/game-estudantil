import fs from 'node:fs';

const app = fs.readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const viewport = fs.readFileSync(new URL('../src/components/GameViewport.tsx', import.meta.url), 'utf8');

const checks = [
  {
    source: app,
    message: 'A ação de novo jogo tem de abrir o ecrã de jogo.',
    pattern: /const handleStartNewRun\s*=\s*\(\)\s*=>\s*\{[\s\S]*?setScreen\('PLAYING'\)/,
  },
  {
    source: viewport,
    message: 'O início da história tem de enfileirar o diálogo introdutório.',
    pattern: /return\s*\[[\s\S]*?t\.story\.intro_1[\s\S]*?t\.story\.intro_2[\s\S]*?t\.story\.intro_3[\s\S]*?\];/,
  },
  {
    source: viewport,
    message: 'O diálogo da história tem de ser apresentado no ecrã único.',
    pattern: /\{dialogueQueue\.length\s*>\s*0\s*&&\s*\([\s\S]*?<DialogueBox[\s\S]*?line=\{dialogueQueue\[0\]\}/,
  },
  {
    source: viewport,
    message: 'Avançar o diálogo tem de consumir a linha atual.',
    pattern: /onAdvance=\{\(\)\s*=>\s*setDialogueQueue\(\(prev\)\s*=>\s*prev\.slice\(1\)\)\}/,
  },
  {
    source: viewport,
    message: 'Os controlos táteis só aparecem depois do diálogo inicial.',
    pattern: /settings\.controlMode\s*===\s*'touch'[\s\S]*?dialogueQueue\.length\s*===\s*0[\s\S]*?<TouchControls/,
  },
  {
    source: app,
    message: 'O ecrã de jogo tem de renderizar o componente principal.',
    pattern: /<GameViewport[\s\S]*?onReturnToStart=/,
  },
];

let failed = false;
for (const { source, message, pattern } of checks) {
  if (!pattern.test(source)) {
    console.error(`✗ ${message}`);
    failed = true;
  } else {
    console.log(`✓ ${message}`);
  }
}

if (failed) process.exit(1);
console.log('Validação do percurso de início da história concluída.');
