import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {offlineDownloadsPlugin} from './vite-download-plugin.ts';

export default defineConfig(() => ({
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds and get picked up by Workbox precaching. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        writeBundle(): void {
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      VitePWA({
        // 'prompt' keeps control of the reload: a new build must never reload
        // the page in the middle of a run. The app applies it from the menus.
        registerType: 'prompt',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'Maldição Estudantil Final Edition',
          short_name: 'Maldição FE',
          description: 'Maldição Estudantil Final Edition — jogo 2D de terror e visual novel ambientado numa escola assombrada.',
          theme_color: '#070709',
          background_color: '#070709',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,svg,woff,woff2}'],
          globIgnores: ['downloads/**'],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/downloads\//],
          runtimeCaching: [
            {
              urlPattern: /\/src\/assets\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'local-game-assets',
                expiration: {
                  maxEntries: 64,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      offlineDownloadsPlugin(),
    ],
    build: {
      // Keep the multilingual game data split from application code. The main
      // translations module is a single source module (so Rolldown cannot split
      // it further); its minified bundle is about 517 kB, but only about 190 kB gzip.
      chunkSizeWarningLimit: 550,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'three-core',
                test: /node_modules[\\/]three[\\/]build[\\/]three\.core\.js$/,
                priority: 2,
              },
              {
                name: 'three',
                test: /node_modules[\\/]three[\\/]/,
                priority: 1,
              },
              {
                name: 'game-data',
                test: /src[\\/]game[\\/](worldData|schoolExpansionData)\.ts$/,
              },
              {
                name: 'translations-core',
                test: /src[\\/]i18n[\\/]translations\.ts$/,
                includeDependenciesRecursively: false,
                priority: 2,
              },
              {
                name: 'translations',
                test: /src[\\/]i18n[\\/]/,
                priority: 1,
              },
              {
                name: 'game-rendering',
                test: /src[\\/]game[\\/](pixelEnvironment|pixelSprites|canvasRenderer)\.ts$/,
              },
              {
                name: 'game-ui',
                test: /src[\\/]components[\\/](DialogueBox|RpgDuelModal|SawFighterModal|SawPuzzleModal|WhiteDayPuzzleModal|InventoryModal|LockerCodeModal|FountainCodeModal|RedDiaryModal|SmartphoneCheatModal)\.tsx$/,
              },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
}));
