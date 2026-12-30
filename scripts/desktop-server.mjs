import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncPlugins } from './sync-plugins.mjs';
import { syncMusic } from './sync-music.mjs';
import { syncSfx } from './sync-sfx.mjs';
import { getMimeType, parseByteRange, resolveSafeSubpath, sendFile } from './desktop-server/httpHelpers.mjs';
import { openDesktopWindow } from './desktop-server/browserLauncher.mjs';

export { getMimeType, parseByteRange, resolveSafeSubpath };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function serveLiveDir(req, res, pathname, prefix, baseDir) {
  if (!pathname.startsWith(prefix)) return false;
  const livePath = resolveSafeSubpath(baseDir, pathname.slice(prefix.length));
  if (!livePath || !sendFile(req, res, livePath, 'no-cache')) {
    res.statusCode = 404;
    res.end('Not found');
  }
  return true;
}

export function createDesktopServer(options = {}) {
  const targetRoot = options.rootDir ? path.resolve(options.rootDir) : rootDir;
  const distDir = path.join(targetRoot, 'dist');
  const publicMusicDir = path.join(targetRoot, 'public/music');
  const publicSfxDir = path.join(targetRoot, 'public/sfx');
  const publicPluginsDir = path.join(targetRoot, 'public/plugins');

  return http.createServer((req, res) => {
    const pathname = (req.url || '/').split('?')[0];

    if (pathname === '/music/index.json') {
      const manifest = syncMusic(targetRoot);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ version: 1, tracks: manifest.tracks }));
      return;
    }

    if (pathname === '/sfx/manifest.json') {
      const manifest = syncSfx(targetRoot);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ version: 2, totalFiles: manifest.totalFiles, folders: manifest.folders }));
      return;
    }

    if (pathname === '/plugins/index.json') {
      syncPlugins();
      const idxPath = path.join(publicPluginsDir, 'index.json');
      if (sendFile(req, res, idxPath, 'no-store')) return;
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ version: 1, objects: [], maps: [] }));
      return;
    }

    if (serveLiveDir(req, res, pathname, '/music/', publicMusicDir)) return;
    if (serveLiveDir(req, res, pathname, '/sfx/', publicSfxDir)) return;
    if (serveLiveDir(req, res, pathname, '/plugins/', publicPluginsDir)) return;

    const fileCandidate = resolveSafeSubpath(distDir, pathname === '/' ? 'index.html' : pathname);
    const cache = pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
    if (fileCandidate && sendFile(req, res, fileCandidate, cache)) return;

    if (!path.extname(pathname)) {
      if (sendFile(req, res, path.join(distDir, 'index.html'), 'no-cache')) return;
    }

    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Not found');
  });
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  const portArg = process.argv.find((a) => a.startsWith('--port='));
  const port = portArg ? Number(portArg.slice('--port='.length)) || 3000 : Number(process.env.PORT || 3000);
  const shouldOpen = process.argv.includes('--open');
  if (!fs.existsSync(path.join(rootDir, 'dist/index.html'))) {
    console.error('[FLOW-ANIMATION] Folder dist/ belum ada. Jalankan "npm run build" dulu.');
    process.exit(1);
  }

  const pluginInfo = syncPlugins();
  const musicInfo = syncMusic(rootDir);
  const sfxInfo = syncSfx(rootDir);
  const url = `http://127.0.0.1:${port}`;
  const server = createDesktopServer({ rootDir });

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.log(`[FLOW-ANIMATION] Server sudah aktif di ${url}`);
      if (shouldOpen) console.log(`[FLOW-ANIMATION] Membuka jendela desktop (${openDesktopWindow(url)}) -> ${url}`);
      process.exit(0);
    }
    console.error('[FLOW-ANIMATION] Gagal menjalankan server lokal:', err);
    process.exit(1);
  });

  server.listen(port, '127.0.0.1', () => {
    console.log('===============================================');
    console.log('  FLOW-ANIMATION Desktop Studio');
    console.log(`  URL    : ${url}`);
    console.log(`  Music  : ${musicInfo.trackCount} lagu di public/music/`);
    console.log(`  SFX    : ${sfxInfo.totalFiles} audio (${sfxInfo.folderCount} folder) di public/sfx/`);
    console.log(`  Plugin : ${pluginInfo.runtimeObjectCount} objek, ${pluginInfo.runtimeMapCount} peta runtime`);
    console.log('  Tekan Ctrl+C untuk menutup server lokal.');
    console.log('===============================================');
    if (shouldOpen) console.log(`[FLOW-ANIMATION] Membuka jendela desktop (${openDesktopWindow(url)})...`);
  });
}
