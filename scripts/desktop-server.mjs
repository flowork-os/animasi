import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { syncPlugins } from './sync-plugins.mjs';
import { syncMusic } from './sync-music.mjs';
import { syncSfx } from './sync-sfx.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.obj': 'text/plain; charset=utf-8',
  '.fbx': 'application/octet-stream',
  '.zip': 'application/zip',
};

export function getMimeType(filePath) {
  return MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

export function resolveSafeSubpath(baseDir, urlPath) {
  let decoded = '';
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null;
  }
  const cleanRel = decoded.replace(/^\/+/, '');
  const resolvedBase = path.resolve(baseDir);
  const candidate = path.resolve(resolvedBase, cleanRel);
  if (candidate !== resolvedBase && !candidate.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return candidate;
}

export function parseByteRange(rangeHeader, totalSize) {
  if (!rangeHeader || !rangeHeader.startsWith('bytes=') || totalSize <= 0) return null;
  const spec = rangeHeader.slice(6).split(',')[0].trim();
  const [rawStart, rawEnd] = spec.split('-');
  if (rawStart === '' && rawEnd === '') return null;
  let start;
  let end;
  if (rawStart === '') {
    const suffixLen = Number(rawEnd);
    if (!Number.isFinite(suffixLen) || suffixLen <= 0) return null;
    start = Math.max(0, totalSize - Math.floor(suffixLen));
    end = totalSize - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === '' ? totalSize - 1 : Number(rawEnd);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  start = Math.max(0, Math.floor(start));
  end = Math.min(totalSize - 1, Math.floor(end));
  if (start > end || start >= totalSize) return null;
  return { start, end };
}

function sendFile(req, res, filePath, cacheControl = 'no-cache') {
  let stat;
  try {
    stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
  } catch {
    return false;
  }
  const mime = getMimeType(filePath);
  const range = parseByteRange(req.headers.range, stat.size);
  res.setHeader('Content-Type', mime);
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', cacheControl);

  if (range) {
    res.statusCode = 206;
    res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${stat.size}`);
    res.setHeader('Content-Length', String(range.end - range.start + 1));
    if (req.method === 'HEAD') {
      res.end();
      return true;
    }
    fs.createReadStream(filePath, { start: range.start, end: range.end }).pipe(res);
    return true;
  }

  res.statusCode = 200;
  res.setHeader('Content-Length', String(stat.size));
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  fs.createReadStream(filePath).pipe(res);
  return true;
}

export function createDesktopServer(options = {}) {
  const targetRoot = options.rootDir ? path.resolve(options.rootDir) : rootDir;
  const distDir = path.join(targetRoot, 'dist');
  const publicMusicDir = path.join(targetRoot, 'public/music');
  const publicSfxDir = path.join(targetRoot, 'public/sfx');
  const publicPluginsDir = path.join(targetRoot, 'public/plugins');

  return http.createServer((req, res) => {
    const rawUrl = req.url || '/';
    const pathname = rawUrl.split('?')[0];

    // Live auto-index endpoints so dropping files into public/music/ or public/plugins/ works without rebuild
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
      res.end(
        JSON.stringify({
          version: 2,
          totalFiles: manifest.totalFiles,
          folders: manifest.folders,
        }),
      );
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

    // Serve newly added public/music/* and public/plugins/* directly from disk first (never fall through to SPA HTML on traversal/404)
    if (pathname.startsWith('/music/')) {
      const rel = pathname.slice('/music/'.length);
      const livePath = resolveSafeSubpath(publicMusicDir, rel);
      if (!livePath) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      if (sendFile(req, res, livePath, 'no-cache')) return;
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    if (pathname.startsWith('/sfx/')) {
      const rel = pathname.slice('/sfx/'.length);
      const livePath = resolveSafeSubpath(publicSfxDir, rel);
      if (!livePath) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      if (sendFile(req, res, livePath, 'no-cache')) return;
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    if (pathname.startsWith('/plugins/')) {
      const rel = pathname.slice('/plugins/'.length);
      const livePath = resolveSafeSubpath(publicPluginsDir, rel);
      if (!livePath) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      if (sendFile(req, res, livePath, 'no-cache')) return;
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    // Static dist/ assets
    const fileCandidate = resolveSafeSubpath(distDir, pathname === '/' ? 'index.html' : pathname);
    if (fileCandidate && sendFile(req, res, fileCandidate, pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache')) {
      return;
    }

    // SPA fallback to dist/index.html
    if (!path.extname(pathname)) {
      const indexFile = path.join(distDir, 'index.html');
      if (sendFile(req, res, indexFile, 'no-cache')) return;
    }

    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Not found');
  });
}

function findChromiumBin() {
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env.LocalAppData || '', 'Google\\Chrome\\Application\\chrome.exe'),
          path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Microsoft\\Edge\\Application\\msedge.exe'),
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe'),
        ]
      : ['google-chrome', 'chromium', 'chromium-browser', 'brave-browser', 'microsoft-edge'];

  if (process.platform === 'win32') {
    return candidates.find((p) => p && fs.existsSync(p)) || null;
  }

  const pathDirs = (process.env.PATH || '').split(path.delimiter);
  for (const bin of candidates) {
    for (const dir of pathDirs) {
      const full = path.join(dir, bin);
      if (fs.existsSync(full)) return full;
    }
  }
  return null;
}

function openDesktopWindow(url) {
  const browser = findChromiumBin();
  if (browser) {
    const args = [`--app=${url}`, '--window-size=1440,900', '--no-first-run'];
    const child = spawn(browser, args, { detached: true, stdio: 'ignore' });
    child.unref();
    return `app-window (${path.basename(browser)})`;
  }
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    return 'default-browser';
  }
  if (process.platform === 'darwin') {
    spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    return 'default-browser';
  }
  spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  return 'default-browser';
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  const portArg = process.argv.find((a) => a.startsWith('--port='));
  const port = portArg ? Number(portArg.slice('--port='.length)) || 3000 : Number(process.env.PORT || 3000);
  const shouldOpen = process.argv.includes('--open');
  const distIndex = path.join(rootDir, 'dist/index.html');

  if (!fs.existsSync(distIndex)) {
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
      if (shouldOpen) {
        const mode = openDesktopWindow(url);
        console.log(`[FLOW-ANIMATION] Membuka jendela desktop (${mode}) -> ${url}`);
      }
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
    if (shouldOpen) {
      const mode = openDesktopWindow(url);
      console.log(`[FLOW-ANIMATION] Membuka jendela desktop (${mode})...`);
    }
  });
}
