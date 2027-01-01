import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { syncWallpapers } from './scripts/sync-wallpapers.mjs';

function wallpaperAutoIndexPlugin(): Plugin {
  const wpDir = path.resolve(process.cwd(), 'public/vclip-wallpapers');
  return {
    name: 'vclip-wallpaper-auto-index',
    buildStart() {
      syncWallpapers();
    },
    configureServer(server) {
      server.watcher.add(wpDir);
      let timer: ReturnType<typeof setTimeout> | null = null;
      const onChange = (filePath: string) => {
        if (!filePath.startsWith(wpDir)) return;
        if (filePath.endsWith('index.json') || filePath.toLowerCase().endsWith('readme.md')) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          const res = syncWallpapers();
          if (res.changed) server.ws.send({ type: 'full-reload' });
        }, 250);
      };
      server.watcher.on('add', onChange);
      server.watcher.on('change', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), wallpaperAutoIndexPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 2500,
  },
});
