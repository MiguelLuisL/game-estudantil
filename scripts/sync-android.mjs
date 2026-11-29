import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const distDir = path.join(rootDir, 'dist');
const androidWwwDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'assets', 'www');
const iconSrc = path.join(rootDir, 'public', 'pwa-512x512.png');
const mipmapDirs = [
  path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'mipmap-xxxhdpi'),
  path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'mipmap-xxhdpi'),
  path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'mipmap-xhdpi'),
  path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'mipmap-hdpi'),
  path.join(rootDir, 'android', 'app', 'src', 'main', 'res', 'mipmap-mdpi'),
];

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('dist/index.html nao encontrado. Execute "npm run build" antes de sincronizar.');
  process.exit(1);
}

fs.rmSync(androidWwwDir, { recursive: true, force: true });
fs.mkdirSync(androidWwwDir, { recursive: true });

for (const entry of fs.readdirSync(distDir, { withFileTypes: true })) {
  if (entry.name === 'downloads') continue;
  const src = path.join(distDir, entry.name);
  const dest = path.join(androidWwwDir, entry.name);
  fs.cpSync(src, dest, {
    recursive: true,
    force: true,
    filter: (itemSrc) => !itemSrc.includes(`${path.sep}assets${path.sep}aistudio`),
  });
}

if (fs.existsSync(iconSrc)) {
  for (const dir of mipmapDirs) {
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher.png'));
    fs.copyFileSync(iconSrc, path.join(dir, 'ic_launcher_round.png'));
  }
}

console.log('Assets Web sincronizados com android/app/src/main/assets/www');
