import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export const IMAGE_WALLPAPER_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
export const VIDEO_WALLPAPER_EXTS = new Set(['.mp4', '.webm', '.mov']);
export const WALLPAPER_EXTS = new Set([...IMAGE_WALLPAPER_EXTS, ...VIDEO_WALLPAPER_EXTS]);

const MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === content) return false;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function toSafeId(filename) {
  const stem = path.basename(filename, path.extname(filename)).toLowerCase();
  const slug = stem.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return slug ? `wp_${slug}` : 'wp_media';
}

function formatLabel(filename) {
  const stem = path.basename(filename, path.extname(filename))
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stem) return filename;
  if (/^\d+$/.test(stem)) return `Wallpaper ${stem}`;
  return stem.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Lightweight zero-dependency header probe reading only up to 64 KB.
 */
function readImageHeader(filePath, fileSize) {
  const len = Math.min(fileSize, 65536);
  const buf = Buffer.alloc(len);
  const fd = fs.openSync(filePath, 'r');
  try { fs.readSync(fd, buf, 0, len, 0); } finally { fs.closeSync(fd); }
  return readImageSize(buf);
}

function readImageSize(buf) {
  try {
    if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let off = 2;
      while (off + 9 < buf.length) {
        if (buf[off] !== 0xff) break;
        const marker = buf[off + 1];
        if (marker >= 0xc0 && marker <= 0xc3) {
          return { height: buf.readUInt16BE(off + 5), width: buf.readUInt16BE(off + 7) };
        }
        const len = buf.readUInt16BE(off + 2);
        if (len < 2) break;
        off += 2 + len;
      }
    }
    if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
      if (chunk === 'VP8L' && buf.length >= 25) {
        const bits = buf.readUInt32LE(21);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
      if (chunk === 'VP8 ' && buf.length >= 30) {
        return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      }
    }
  } catch {
    // Ignore malformed headers; runtime loader falls back cleanly
  }
  return { width: 1280, height: 720 };
}

export function syncWallpapers(targetRootDir = rootDir) {
  const wpDir = path.join(targetRootDir, 'public/vclip-wallpapers');
  fs.mkdirSync(wpDir, { recursive: true });

  const files = fs
    .readdirSync(wpDir)
    .filter((f) => {
      if (f.startsWith('.') || f.toLowerCase() === 'index.json' || f.toLowerCase() === 'readme.md') return false;
      const fullPath = path.join(wpDir, f);
      if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) return false;
      return WALLPAPER_EXTS.has(path.extname(f).toLowerCase());
    })
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  const seenIds = new Set();
  const wallpapers = files.map((f) => {
    const fullPath = path.join(wpDir, f);
    const ext = path.extname(f).toLowerCase();
    const isVideo = VIDEO_WALLPAPER_EXTS.has(ext);
    const sizeBytes = fs.statSync(fullPath).size;
    const { width, height } = isVideo ? { width: 1280, height: 720 } : readImageHeader(fullPath, sizeBytes);
    const aspectRatio = Number((width / Math.max(1, height)).toFixed(3));
    const isEquirectangular = aspectRatio >= 1.9 && aspectRatio <= 2.15;
    let id = toSafeId(f);
    let n = 2;
    while (seenIds.has(id)) { id = `${toSafeId(f)}_${n++}`; }
    seenIds.add(id);
    return {
      id,
      file: f,
      label: formatLabel(f),
      url: `/vclip-wallpapers/${encodeURIComponent(f)}`,
      kind: isVideo ? 'video' : 'image',
      mimeType: MIME_BY_EXT[ext] ?? (isVideo ? 'video/mp4' : 'image/png'),
      width,
      height,
      aspectRatio,
      isEquirectangular,
      sizeBytes,
    };
  });

  const indexPath = path.join(wpDir, 'index.json');
  let jsonChanged = true;
  if (fs.existsSync(indexPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
      if (JSON.stringify(prev.wallpapers ?? []) === JSON.stringify(wallpapers)) jsonChanged = false;
    } catch { jsonChanged = true; }
  }
  if (jsonChanged) {
    writeIfChanged(
      indexPath,
      JSON.stringify({ version: 2, generatedAt: new Date().toISOString(), wallpapers }, null, 2) + '\n',
    );
  }

  const tsContent = [
    '// AUTO-GENERATED by scripts/sync-wallpapers.mjs — DO NOT EDIT MANUALLY.',
    '// Drop or delete .png/.jpg/.jpeg/.webp/.mp4/.webm/.mov files in public/vclip-wallpapers/ to auto-index.',
    '',
    "export type VClipWallpaperKind = 'image' | 'video';",
    '',
    'export interface VClipWallpaperEntry {',
    '  id: string;',
    '  file: string;',
    '  label: string;',
    '  url: string;',
    '  kind: VClipWallpaperKind;',
    '  mimeType?: string;',
    '  durationSec?: number;',
    '  width: number;',
    '  height: number;',
    '  aspectRatio: number;',
    '  isEquirectangular: boolean;',
    '  sizeBytes: number;',
    '}',
    '',
    `export const VCLIP_WALLPAPERS: readonly VClipWallpaperEntry[] = ${JSON.stringify(wallpapers, null, 2)};`,
    '',
    'export const VCLIP_WALLPAPER_IDS: readonly string[] = VCLIP_WALLPAPERS.map((w) => w.id);',
    '',
  ].join('\n');

  const tsChanged = writeIfChanged(path.join(targetRootDir, 'src/vclip/wallpapers.generated.ts'), tsContent);
  return { count: wallpapers.length, changed: jsonChanged || tsChanged, wallpapers };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  const res = syncWallpapers();
  console.log(`[sync-wallpapers] ${res.count} wallpaper(s) indexed in public/vclip-wallpapers/${res.changed ? ' (updated)' : ''}`);
}
