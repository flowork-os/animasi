import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export const MUSIC_EXTS = new Set(['.mp3', '.ogg', '.wav', '.m4a', '.aac', '.flac', '.webm']);

function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath)) {
    const prev = fs.readFileSync(filePath, 'utf8');
    if (prev === content) return false;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function formatTrackName(filename) {
  return path
    .basename(filename, path.extname(filename))
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function syncMusic(targetRootDir = rootDir) {
  const musicDir = path.join(targetRootDir, 'public/music');
  fs.mkdirSync(musicDir, { recursive: true });

  const files = fs
    .readdirSync(musicDir)
    .filter((f) => {
      if (f.startsWith('.') || f.toLowerCase() === 'index.json' || f.toLowerCase() === 'readme.md') {
        return false;
      }
      const fullPath = path.join(musicDir, f);
      if (!fs.statSync(fullPath).isFile()) return false;
      return MUSIC_EXTS.has(path.extname(f).toLowerCase());
    })
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  const tracks = files.map((f) => {
    const fullPath = path.join(musicDir, f);
    const stat = fs.statSync(fullPath);
    const ext = path.extname(f).slice(1).toLowerCase();
    return {
      id: `folder:${f}`,
      file: f,
      name: formatTrackName(f) || f,
      url: `/music/${encodeURIComponent(f)}`,
      format: ext,
      sizeBytes: stat.size,
    };
  });

  const manifestJson =
    JSON.stringify(
      {
        version: 1,
        generatedAt: new Date().toISOString(),
        tracks,
      },
      null,
      2,
    ) + '\n';

  // Compare ignoring generatedAt so we don't thrash disk when track list is unchanged
  const indexPath = path.join(musicDir, 'index.json');
  let changed = true;
  if (fs.existsSync(indexPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
      if (JSON.stringify(prev.tracks ?? []) === JSON.stringify(tracks)) {
        changed = false;
      }
    } catch {
      changed = true;
    }
  }
  if (changed) {
    writeIfChanged(indexPath, manifestJson);
  }

  return {
    trackCount: tracks.length,
    changed,
    tracks,
  };
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  const res = syncMusic();
  console.log(`[sync-music] ${res.trackCount} track(s) indexed in public/music/${res.changed ? ' (updated)' : ''}`);
}
