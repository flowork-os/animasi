import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {syncPlugins} from './scripts/sync-plugins.mjs';
import {syncMusic} from './scripts/sync-music.mjs';
import {syncSfx} from './scripts/sync-sfx.mjs';

export default defineConfig(() => {
  return {
    plugins: [
      {
        name: 'flow-plugin-registry',
        buildStart(): void {
          syncPlugins();
        },
        configureServer(server): void {
          syncPlugins();
          const watchTargets = [
            path.resolve(__dirname, 'src/objects'),
            path.resolve(__dirname, 'src/maps'),
            path.resolve(__dirname, 'public/plugins'),
          ];
          const onChange = (file: string): void => {
            if (file.endsWith('index.ts') || file.endsWith('index.json')) return;
            if (watchTargets.some((dir) => file.startsWith(dir))) {
              syncPlugins();
            }
          };
          server.watcher.on('add', onChange);
          server.watcher.on('unlink', onChange);
        },
      },
      {
        name: 'flow-music-registry',
        buildStart(): void {
          syncMusic();
        },
        configureServer(server): void {
          syncMusic();
          const musicDir = path.resolve(__dirname, 'public/music');
          // Re-scan public/music/ on every manifest fetch so Scan Ulang works even when file watching is disabled
          server.middlewares.use('/music/index.json', (_req, res) => {
            const manifest = syncMusic();
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify({ version: 1, tracks: manifest.tracks }));
          });
          const onChange = (file: string): void => {
            if (file.endsWith('index.json') || file.toLowerCase().endsWith('readme.md')) return;
            if (file.startsWith(musicDir)) {
              syncMusic();
            }
          };
          server.watcher.on('add', onChange);
          server.watcher.on('unlink', onChange);
        },
      },
      {
        name: 'flow-sfx-registry',
        buildStart(): void {
          syncSfx();
        },
        configureServer(server): void {
          syncSfx();
          const sfxDir = path.resolve(__dirname, 'public/sfx');
          // Re-scan public/sfx/** on every manifest fetch so Scan Ulang SFX works even with DISABLE_HMR=true
          server.middlewares.use('/sfx/manifest.json', (_req, res) => {
            const manifest = syncSfx();
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(
              JSON.stringify({
                version: 2,
                totalFiles: manifest.totalFiles,
                folders: manifest.folders,
              }),
            );
          });
          const onChange = (file: string): void => {
            if (file.endsWith('manifest.json') || file.toLowerCase().endsWith('readme.md')) return;
            if (file.startsWith(sfxDir)) {
              syncSfx();
            }
          };
          server.watcher.on('add', onChange);
          server.watcher.on('unlink', onChange);
        },
      },
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: 'FLOW-ANIMATION',
          short_name: 'FlowAnim',
          description: 'Studio peta 3D & simulator edukasi anak interaktif lintas OS untuk YouTube Kids & OBS.',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'any',
          theme_color: '#0d131c',
          background_color: '#0b1017',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
          navigateFallback: '/index.html',
          runtimeCaching: [
            {
              urlPattern: ({url}) => url.origin === 'https://fonts.googleapis.com',
              handler: 'StaleWhileRevalidate',
              options: {cacheName: 'google-fonts-stylesheets'},
            },
            {
              urlPattern: ({url}) => url.origin === 'https://fonts.gstatic.com',
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                expiration: {maxEntries: 20, maxAgeSeconds: 365 * 24 * 60 * 60},
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
