import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { Plugin } from 'vite';

const HTML_FILENAME = 'Maldicao-Estudantil-Offline.html';
const ZIP_FILENAME = 'Maldicao-Estudantil-PC.zip';
const ANDROID_ZIP_FILENAME = 'Maldicao-Estudantil-Android.zip';
const TABLET_ZIP_FILENAME = 'Maldicao-Estudantil-Tablet.zip';

interface ZipEntryInput {
  name: string;
  data: Buffer;
  executable?: boolean;
}

function createZipBuffer(entries: ZipEntryInput[]): Buffer {
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const uncompressed = entry.data;
    const compressed = zlib.deflateRawSync(uncompressed, { level: 6 });
    const useDeflate = compressed.length < uncompressed.length;
    const payload = useDeflate ? compressed : uncompressed;
    const method = useDeflate ? 8 : 0;
    const crc = zlib.crc32(uncompressed) >>> 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE((3 << 8) | 20, 4); // Unix + PKZIP 2.0
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    const mode = entry.executable ? 0o100755 : 0o100644;
    centralHeader.writeUInt32LE((mode << 16) >>> 0, 38);
    centralHeader.writeUInt32LE(offset >>> 0, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset >>> 0, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

function collectSourceFiles(dir: string, exts: Set<string>, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, exts, out);
    } else if (exts.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

function getLatestSourceMtime(rootDir: string): number {
  const files = [
    path.join(rootDir, 'index.html'),
    path.join(rootDir, 'vite-download-plugin.ts'),
    path.join(rootDir, 'electron', 'main.cjs'),
    path.join(rootDir, 'electron', 'preload.cjs'),
    path.join(rootDir, 'electron-builder.json'),
    ...collectSourceFiles(path.join(rootDir, 'src'), new Set(['.ts', '.tsx', '.css', '.jpg', '.png'])),
  ];
  let maxMtime = 0;
  for (const file of files) {
    if (fs.existsSync(file)) {
      const m = fs.statSync(file).mtimeMs;
      if (m > maxMtime) maxMtime = m;
    }
  }
  return maxMtime;
}

function loadEmbeddedAssetMap(rootDir: string): Record<string, string> {
  const imagesDir = path.join(rootDir, 'src', 'assets', 'images');
  const map: Record<string, string> = {};
  if (!fs.existsSync(imagesDir)) return map;
  for (const file of fs.readdirSync(imagesDir)) {
    const full = path.join(imagesDir, file);
    if (!fs.statSync(full).isFile()) continue;
    const ext = path.extname(file).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.svg' ? 'image/svg+xml' : 'image/jpeg';
    const b64 = fs.readFileSync(full).toString('base64');
    map[`/src/assets/images/${file}`] = `data:${mime};base64,${b64}`;
  }
  return map;
}

async function compileCssFallback(rootDir: string): Promise<string> {
  const distAssetsDir = path.join(rootDir, 'dist', 'assets');
  if (fs.existsSync(distAssetsDir)) {
    const cssFiles = fs.readdirSync(distAssetsDir).filter((f) => f.endsWith('.css'));
    if (cssFiles.length > 0) {
      const cssFilePath = path.join(distAssetsDir, cssFiles[0]);
      if (fs.statSync(cssFilePath).mtimeMs >= getLatestSourceMtime(rootDir)) {
        return fs.readFileSync(cssFilePath, 'utf8');
      }
    }
  }

  const indexCssPath = path.join(rootDir, 'src', 'index.css');
  const rawCss = fs.existsSync(indexCssPath) ? fs.readFileSync(indexCssPath, 'utf8') : '';
  try {
    const twNode = await import('@tailwindcss/node');
    const compiler = await twNode.compile(rawCss, {
      base: path.join(rootDir, 'src'),
      onDependency: () => {},
    });
    const sourceFiles = [
      path.join(rootDir, 'index.html'),
      ...collectSourceFiles(path.join(rootDir, 'src'), new Set(['.ts', '.tsx'])),
    ];
    const tokenSet = new Set<string>();
    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const matches = content.match(/[A-Za-z0-9_:/\[\].!%#-]+/g);
      if (matches) {
        for (const tok of matches) tokenSet.add(tok);
      }
    }
    const built = compiler.build(Array.from(tokenSet));
    return twNode.optimize ? twNode.optimize(built, { minify: true }).code : built;
  } catch {
    return rawCss;
  }
}

async function compileStandaloneBundle(
  rootDir: string,
  explicitCss?: string
): Promise<{ htmlBuf: Buffer; zipBuf: Buffer; androidZipBuf: Buffer; tabletZipBuf: Buffer }> {
  const esbuild = await import('esbuild');
  const assetMap = loadEmbeddedAssetMap(rootDir);

  const result = await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    minify: true,
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env.DEV': 'false',
      'import.meta.env.PROD': 'true',
      'import.meta.env.MODE': '"production"',
      'import.meta.env.VITE_STANDALONE_HTML': '"true"',
      'import.meta.env.VITE_GAME_AI_API_URL': JSON.stringify(process.env.VITE_GAME_AI_API_URL || ''),
    },
    plugins: [
      {
        name: 'standalone-offline-plugin',
        setup(build) {
          build.onResolve({ filter: /^virtual:pwa-register$/ }, () => ({
            path: 'virtual:pwa-register',
            namespace: 'pwa-stub',
          }));
          build.onLoad({ filter: /.*/, namespace: 'pwa-stub' }, () => ({
            contents: 'export function registerSW(){ return function(){ return Promise.resolve(); }; }',
            loader: 'js',
          }));
          build.onLoad({ filter: /\.css$/ }, () => ({
            contents: '',
            loader: 'js',
          }));
        },
      },
    ],
  });

  let jsCode = result.outputFiles[0]?.text ?? '';
  jsCode = jsCode.replace(/(["'`])(\/src\/assets\/images\/[^"'`]+)\1/g, (full, quote, assetPath) => {
    const dataUri = assetMap[assetPath];
    return dataUri ? `${quote}${dataUri}${quote}` : full;
  });
  jsCode = jsCode.replace(/<\/script/gi, '<\\/script');

  const cssCode = (explicitCss ?? (await compileCssFallback(rootDir))).replace(/<\/style/gi, '<\\/style');
  const svgIconPath = path.join(rootDir, 'public', 'icon.svg');
  const iconHref = fs.existsSync(svgIconPath)
    ? `data:image/svg+xml;base64,${fs.readFileSync(svgIconPath).toString('base64')}`
    : '';

  const html = `<!doctype html>
<html lang="pt">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#070709" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="format-detection" content="telephone=no" />
  <title>Maldição Estudantil</title>
  ${iconHref ? `<link rel="icon" type="image/svg+xml" href="${iconHref}" />` : ''}
  <style>${cssCode}</style>
</head>
<body class="bg-[#070709] text-[#EAE6E1] antialiased selection:bg-red-900/60 selection:text-white overflow-hidden">
  <div id="root"></div>
  <script>window.__STANDALONE_OFFLINE__ = true;</script>
  <script>${jsCode}</script>
</body>
</html>
`;

  const htmlBuf = Buffer.from(html, 'utf8');

  const windowsBat = Buffer.from(
    [
      '@echo off',
      'setlocal',
      'title Maldicao Estudantil - App',
      `set "GAMEFILE=%~dp0${HTML_FILENAME}"`,
      'set "URLFILE=%GAMEFILE:\\=/%"',
      'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="file:///%URLFILE%"',
      '  exit /b',
      ')',
      'if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="file:///%URLFILE%"',
      '  exit /b',
      ')',
      'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="file:///%URLFILE%"',
      '  exit /b',
      ')',
      'if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" --app="file:///%URLFILE%"',
      '  exit /b',
      ')',
      'start "" "%GAMEFILE%"',
      '',
    ].join('\r\n'),
    'utf8'
  );
  const unixLauncher = Buffer.from(
    [
      '#!/usr/bin/env sh',
      'DIR="$(cd "$(dirname "$0")" && pwd)"',
      `FILE="$DIR/${HTML_FILENAME}"`,
      'if [ -d "/Applications/Google Chrome.app" ]; then',
      '  open -a "Google Chrome" --args --app="file://$FILE"',
      'elif [ -d "/Applications/Microsoft Edge.app" ]; then',
      '  open -a "Microsoft Edge" --args --app="file://$FILE"',
      'elif command -v google-chrome >/dev/null 2>&1; then',
      '  google-chrome --app="file://$FILE" >/dev/null 2>&1 &',
      'elif command -v chromium >/dev/null 2>&1; then',
      '  chromium --app="file://$FILE" >/dev/null 2>&1 &',
      'elif command -v open >/dev/null 2>&1; then',
      '  open "$FILE"',
      'elif command -v xdg-open >/dev/null 2>&1; then',
      '  xdg-open "$FILE"',
      'else',
      '  echo "Abra o ficheiro no navegador: $FILE"',
      'fi',
      '',
    ].join('\n'),
    'utf8'
  );
  const windowsExeCs = Buffer.from(
    [
      'using System;',
      'using System.Diagnostics;',
      'using System.IO;',
      'using System.Windows.Forms;',
      '',
      'namespace MaldicaoEstudantilDesktop',
      '{',
      '    internal static class Program',
      '    {',
      '        [STAThread]',
      '        private static void Main()',
      '        {',
      '            string baseDir = AppDomain.CurrentDomain.BaseDirectory;',
      `            string htmlPath = Path.Combine(baseDir, "${HTML_FILENAME}");`,
      '            if (!File.Exists(htmlPath))',
      '            {',
      '                DirectoryInfo parent = Directory.GetParent(baseDir.TrimEnd(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar));',
      '                if (parent != null)',
      '                {',
      `                    string altPath = Path.Combine(parent.FullName, "${HTML_FILENAME}");`,
      '                    if (File.Exists(altPath))',
      '                    {',
      '                        htmlPath = altPath;',
      '                    }',
      '                }',
      '            }',
      '',
      '            if (!File.Exists(htmlPath))',
      '            {',
      '                MessageBox.Show(',
      `                    "Ficheiro do jogo nao encontrado:\\n" + htmlPath + "\\n\\nColoque o executavel na mesma pasta de ${HTML_FILENAME}.",`,
      '                    "Maldicao Estudantil",',
      '                    MessageBoxButtons.OK,',
      '                    MessageBoxIcon.Error',
      '                );',
      '                return;',
      '            }',
      '',
      '            string fileUri = new Uri(htmlPath).AbsoluteUri;',
      '            string[] candidates = new string[]',
      '            {',
      '                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\\Edge\\Application\\msedge.exe"),',
      '                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\\Edge\\Application\\msedge.exe"),',
      '                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\\Chrome\\Application\\chrome.exe"),',
      '                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\\Chrome\\Application\\chrome.exe"),',
      '                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\\Chrome\\Application\\chrome.exe"),',
      '                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"BraveSoftware\\Brave-Browser\\Application\\brave.exe")',
      '            };',
      '',
      '            for (int i = 0; i < candidates.Length; i++)',
      '            {',
      '                string exe = candidates[i];',
      '                if (!string.IsNullOrEmpty(exe) && File.Exists(exe))',
      '                {',
      '                    try',
      '                    {',
      '                        ProcessStartInfo appPsi = new ProcessStartInfo();',
      '                        appPsi.FileName = exe;',
      '                        appPsi.Arguments = string.Format("--app=\\"{0}\\" --window-size=1280,760", fileUri);',
      '                        appPsi.UseShellExecute = true;',
      '                        Process.Start(appPsi);',
      '                        return;',
      '                    }',
      '                    catch',
      '                    {',
      '                    }',
      '                }',
      '            }',
      '',
      '            ProcessStartInfo fallbackPsi = new ProcessStartInfo();',
      '            fallbackPsi.FileName = htmlPath;',
      '            fallbackPsi.UseShellExecute = true;',
      '            Process.Start(fallbackPsi);',
      '        }',
      '    }',
      '}',
      '',
    ].join('\r\n'),
    'utf8'
  );

  const windowsExeBuilderBat = Buffer.from(
    [
      '@echo off',
      'setlocal',
      'title Gerar Maldicao-Estudantil.exe',
      'set "CSC="',
      'if exist "%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe" set "CSC=%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"',
      'if "%CSC%"=="" if exist "%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe" set "CSC=%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"',
      'if "%CSC%"=="" (',
      '  echo [ERRO] Compilador .NET Framework 4.x ^(csc.exe^) nao encontrado.',
      '  echo Pode abrir o jogo diretamente com "Jogar-Windows.bat" ou compilar via Electron ^(npm run build:exe^).',
      '  pause',
      '  exit /b 1',
      ')',
      'echo A gerar Maldicao-Estudantil.exe ...',
      '"%CSC%" /nologo /optimize+ /target:winexe /out:"%~dp0Maldicao-Estudantil.exe" /r:System.dll /r:System.Windows.Forms.dll "%~dp0Windows-EXE-Source\\MaldicaoEstudantil.cs"',
      'if errorlevel 1 (',
      '  echo [ERRO] Falha ao gerar o .exe.',
      '  pause',
      '  exit /b 1',
      ')',
      'echo.',
      'echo [OK] Executavel criado: "%~dp0Maldicao-Estudantil.exe"',
      'echo A iniciar o jogo...',
      'start "" "%~dp0Maldicao-Estudantil.exe"',
      '',
    ].join('\r\n'),
    'utf8'
  );

  const readmeTxt = Buffer.from(
    [
      'MALDICAO ESTUDANTIL - APP, EXE WINDOWS & EDICAO OFFLINE (PC, SMARTPHONE & TABLET)',
      '=================================================================================',
      '',
      'PORTUGUES:',
      '- Windows (.EXE nativo em 1 clique): Faca duplo clique em "Gerar-EXE-Windows.bat"',
      '  para criar e abrir automaticamente "Maldicao-Estudantil.exe" (sem precisar de instalar nada).',
      '- Windows (Modo App rapido): Faca duplo clique em "Jogar-Windows.bat" (abre como janela App dedicada via Edge/Chrome).',
      '- Electron (.EXE autonomo com Chromium): Na pasta raiz do projeto execute "npm install && npm run build:exe"',
      '  usando os ficheiros incluidos em "electron/" e "electron-builder.json".',
      '- macOS / Linux (Modo App): Execute "Jogar-Mac-Linux.command" ou abra "' + HTML_FILENAME + '" no navegador.',
      '- Smartphone & Tablet: Abra "' + HTML_FILENAME + '" no Google Chrome (Android) ou Safari (iPad/iPhone).',
      '- A resolucao e os controlos adaptam-se automaticamente a PC, Smartphone e Tablet.',
      '',
      'ENGLISH:',
      '- Windows (.EXE 1-click generator): Double-click "Gerar-EXE-Windows.bat" to compile and run "Maldicao-Estudantil.exe".',
      '- Windows (Quick App Mode): Double-click "Jogar-Windows.bat" to launch a standalone Edge/Chrome App window.',
      '- Standalone Electron .EXE: Run "npm install && npm run build:exe" in the repository root using "electron/" and "electron-builder.json".',
      '- macOS / Linux: Run "Jogar-Mac-Linux.command" or open "' + HTML_FILENAME + '" in your browser.',
      '- Smartphone & Tablet: Open "' + HTML_FILENAME + '" in Google Chrome (Android) or Safari (iOS/iPadOS).',
      '',
    ].join('\r\n'),
    'utf8'
  );

  const androidGuideTxt = Buffer.from(
    [
      'MALDICAO ESTUDANTIL - APP MOBILE OFFLINE & APK ANDROID',
      '======================================================',
      '',
      'PORTUGUES:',
      '1. Extraia este ZIP para a pasta Downloads do telemovel Android.',
      '2. Abra a aplicacao Ficheiros e toque em "' + HTML_FILENAME + '".',
      '3. Escolha abrir com "Google Chrome" (ou Edge / Samsung Internet).',
      '   IMPORTANTE: Evite "Visualizador de HTML", pois este bloqueia som e gravacao.',
      '4. Os controlos tateis, corrida 2.5D, batalha RPG e resolucao ajustam-se automaticamente ao ecra.',
      '5. Gerar APK nativo (.apk): O codigo fonte completo inclui a pasta "android/" e workflows',
      '   em ".github/workflows/" para gerar o APK automaticamente no GitHub Actions (ou via "npm run build:apk").',
      '',
      'ENGLISH:',
      '1. Extract this ZIP into your Android Downloads folder.',
      '2. Open "' + HTML_FILENAME + '" with Google Chrome (avoid built-in HTML Viewer).',
      '3. Touch controls, 2.5D runner, and screen resolution adapt automatically.',
      '4. Native APK build: Use the included "android/" project and ".github/workflows/" for automated GitHub Actions APK builds (or run "npm run build:apk").',
      '',
    ].join('\r\n'),
    'utf8'
  );

  const tabletGuideTxt = Buffer.from(
    [
      'MALDICAO ESTUDANTIL - EDICAO TABLET (ANDROID / IPAD / WINDOWS)',
      '==============================================================',
      '',
      'PORTUGUES:',
      '- Tablet Android: Extraia "' + HTML_FILENAME + '" e abra com Google Chrome.',
      '- iPad (iPadOS): Guarde "' + HTML_FILENAME + '" na app Ficheiros e abra no Safari.',
      '- Tablet Windows: Execute "Gerar-EXE-Windows.bat" ou "Jogar-Windows.bat" (no pacote PC) ou abra "' + HTML_FILENAME + '" no Edge.',
      '- A interface amplia botoes tateis, HUD e ajusta o zoom automaticamente a resolucao do Tablet.',
      '',
      'ENGLISH:',
      '- Android Tablet: Extract "' + HTML_FILENAME + '" and open with Google Chrome.',
      '- iPad: Save "' + HTML_FILENAME + '" in Files and open with Safari.',
      '- Resolution and touch controls adapt automatically.',
      '',
    ].join('\r\n'),
    'utf8'
  );

  const pcEntries: ZipEntryInput[] = [
    { name: `Maldicao-Estudantil/${HTML_FILENAME}`, data: htmlBuf },
    { name: 'Maldicao-Estudantil/Jogar-Windows.bat', data: windowsBat },
    { name: 'Maldicao-Estudantil/Gerar-EXE-Windows.bat', data: windowsExeBuilderBat },
    { name: 'Maldicao-Estudantil/Windows-EXE-Source/MaldicaoEstudantil.cs', data: windowsExeCs },
    { name: 'Maldicao-Estudantil/Jogar-Mac-Linux.command', data: unixLauncher, executable: true },
    { name: 'Maldicao-Estudantil/LEIA-ME.txt', data: readmeTxt },
  ];

  const electronMainPath = path.join(rootDir, 'electron', 'main.cjs');
  const electronPreloadPath = path.join(rootDir, 'electron', 'preload.cjs');
  const electronBuilderPath = path.join(rootDir, 'electron-builder.json');
  if (fs.existsSync(electronMainPath)) {
    pcEntries.push({
      name: 'Maldicao-Estudantil/electron/main.cjs',
      data: fs.readFileSync(electronMainPath),
    });
  }
  if (fs.existsSync(electronPreloadPath)) {
    pcEntries.push({
      name: 'Maldicao-Estudantil/electron/preload.cjs',
      data: fs.readFileSync(electronPreloadPath),
    });
  }
  if (fs.existsSync(electronBuilderPath)) {
    pcEntries.push({
      name: 'Maldicao-Estudantil/electron-builder.json',
      data: fs.readFileSync(electronBuilderPath),
    });
  }

  const zipBuf = createZipBuffer(pcEntries);

  const androidZipBuf = createZipBuffer([
    { name: `Maldicao-Estudantil-Smartphone/${HTML_FILENAME}`, data: htmlBuf },
    { name: 'Maldicao-Estudantil-Smartphone/COMO-JOGAR-ANDROID.txt', data: androidGuideTxt },
  ]);

  const tabletZipBuf = createZipBuffer([
    { name: `Maldicao-Estudantil-Tablet/${HTML_FILENAME}`, data: htmlBuf },
    { name: 'Maldicao-Estudantil-Tablet/COMO-JOGAR-TABLET.txt', data: tabletGuideTxt },
  ]);

  return { htmlBuf, zipBuf, androidZipBuf, tabletZipBuf };
}

export function offlineDownloadsPlugin(): Plugin {
  let rootDir = process.cwd();
  let cachedPackages: {
    builtAt: number;
    htmlBuf: Buffer;
    zipBuf: Buffer;
    androidZipBuf: Buffer;
    tabletZipBuf: Buffer;
  } | null = null;
  let pendingBuild: Promise<{
    htmlBuf: Buffer;
    zipBuf: Buffer;
    androidZipBuf: Buffer;
    tabletZipBuf: Buffer;
  }> | null = null;

  async function ensureDevPackages(): Promise<{
    htmlBuf: Buffer;
    zipBuf: Buffer;
    androidZipBuf: Buffer;
    tabletZipBuf: Buffer;
  }> {
    const downloadsDir = path.join(rootDir, 'dist', 'downloads');
    const htmlPath = path.join(downloadsDir, HTML_FILENAME);
    const zipPath = path.join(downloadsDir, ZIP_FILENAME);
    const androidZipPath = path.join(downloadsDir, ANDROID_ZIP_FILENAME);
    const tabletZipPath = path.join(downloadsDir, TABLET_ZIP_FILENAME);
    const srcMtime = getLatestSourceMtime(rootDir);

    if (cachedPackages && cachedPackages.builtAt >= srcMtime) {
      return {
        htmlBuf: cachedPackages.htmlBuf,
        zipBuf: cachedPackages.zipBuf,
        androidZipBuf: cachedPackages.androidZipBuf,
        tabletZipBuf: cachedPackages.tabletZipBuf,
      };
    }

    if (
      fs.existsSync(htmlPath) &&
      fs.existsSync(zipPath) &&
      fs.existsSync(androidZipPath) &&
      fs.existsSync(tabletZipPath)
    ) {
      const distMtime = Math.min(
        fs.statSync(htmlPath).mtimeMs,
        fs.statSync(zipPath).mtimeMs,
        fs.statSync(androidZipPath).mtimeMs,
        fs.statSync(tabletZipPath).mtimeMs
      );
      if (distMtime >= srcMtime) {
        const htmlBuf = fs.readFileSync(htmlPath);
        const zipBuf = fs.readFileSync(zipPath);
        const androidZipBuf = fs.readFileSync(androidZipPath);
        const tabletZipBuf = fs.readFileSync(tabletZipPath);
        cachedPackages = { builtAt: Date.now(), htmlBuf, zipBuf, androidZipBuf, tabletZipBuf };
        return { htmlBuf, zipBuf, androidZipBuf, tabletZipBuf };
      }
    }

    if (!pendingBuild) {
      pendingBuild = compileStandaloneBundle(rootDir)
        .then((pkg) => {
          cachedPackages = { builtAt: Date.now(), ...pkg };
          pendingBuild = null;
          return pkg;
        })
        .catch((err) => {
          pendingBuild = null;
          throw err;
        });
    }
    return pendingBuild;
  }

  function attachMiddleware(
    middlewares: {
      use: (
        fn: (
          req: { url?: string; method?: string },
          res: {
            statusCode: number;
            setHeader: (name: string, value: string | number) => void;
            end: (body?: Buffer | string) => void;
          },
          next: () => void
        ) => void
      ) => void;
    }
  ) {
    middlewares.use((req, res, next) => {
      const urlPath = (req.url ?? '').split('?')[0];
      if (
        (req.method === 'GET' || req.method === 'HEAD') &&
        (urlPath === `/downloads/${HTML_FILENAME}` ||
          urlPath === `/downloads/${ZIP_FILENAME}` ||
          urlPath === `/downloads/${ANDROID_ZIP_FILENAME}` ||
          urlPath === `/downloads/${TABLET_ZIP_FILENAME}`)
      ) {
        void ensureDevPackages()
          .then(({ htmlBuf, zipBuf, androidZipBuf, tabletZipBuf }) => {
            const isPcZip = urlPath.endsWith(ZIP_FILENAME);
            const isAndroidZip = urlPath.endsWith(ANDROID_ZIP_FILENAME);
            const isTabletZip = urlPath.endsWith(TABLET_ZIP_FILENAME);
            const buf = isPcZip
              ? zipBuf
              : isAndroidZip
                ? androidZipBuf
                : isTabletZip
                  ? tabletZipBuf
                  : htmlBuf;
            const filename = isPcZip
              ? ZIP_FILENAME
              : isAndroidZip
                ? ANDROID_ZIP_FILENAME
                : isTabletZip
                  ? TABLET_ZIP_FILENAME
                  : HTML_FILENAME;
            res.statusCode = 200;
            res.setHeader(
              'Content-Type',
              isPcZip || isAndroidZip || isTabletZip
                ? 'application/zip'
                : 'text/html; charset=utf-8'
            );
            res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
            res.setHeader('X-Content-Type-Options', 'nosniff');
            res.setHeader('Content-Length', buf.length);
            res.setHeader('Cache-Control', 'no-store');
            res.end(req.method === 'HEAD' ? undefined : buf);
          })
          .catch(() => next());
        return;
      }
      next();
    });
  }

  return {
    name: 'maldicao-offline-downloads',
    configResolved(config) {
      rootDir = config.root;
    },
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
    async closeBundle() {
      const distDir = path.join(rootDir, 'dist');
      if (!fs.existsSync(distDir)) return;

      const distAssetsDir = path.join(distDir, 'assets');
      let builtCss = '';
      if (fs.existsSync(distAssetsDir)) {
        const cssFile = fs.readdirSync(distAssetsDir).find((f) => f.endsWith('.css'));
        if (cssFile) {
          builtCss = fs.readFileSync(path.join(distAssetsDir, cssFile), 'utf8');
        }
      }

      const { htmlBuf, zipBuf, androidZipBuf, tabletZipBuf } = await compileStandaloneBundle(
        rootDir,
        builtCss || undefined
      );
      const downloadsDir = path.join(distDir, 'downloads');
      fs.mkdirSync(downloadsDir, { recursive: true });
      fs.writeFileSync(path.join(downloadsDir, HTML_FILENAME), htmlBuf);
      fs.writeFileSync(path.join(downloadsDir, ZIP_FILENAME), zipBuf);
      fs.writeFileSync(path.join(downloadsDir, ANDROID_ZIP_FILENAME), androidZipBuf);
      fs.writeFileSync(path.join(downloadsDir, TABLET_ZIP_FILENAME), tabletZipBuf);
      cachedPackages = { builtAt: Date.now(), htmlBuf, zipBuf, androidZipBuf, tabletZipBuf };
    },
  };
}
