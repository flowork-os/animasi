import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { syncSfx } from './sync-sfx.mjs';
import { EDU_VOICE_CATALOG } from '../src/sim/eduVoiceCatalog.ts';

const OUT_DIR = path.resolve('public/sfx');

// Free Microsoft Edge Neural voices (natural, kid-friendly, zero API key required)
const VOICE_BY_LANG = {
  en: 'en-US-AnaNeural', // Cheerful expressive child-like English narrator
  id: 'id-ID-GadisNeural', // Warm, clear Indonesian narrator
};

// Slight rate boost on short connecting phrases & letters keeps stitching snappy
function getVoiceRate(entry) {
  if (entry.group === 'huruf') return '+0%';
  if (entry.group === 'frasa' && entry.id.includes('quiz_')) return '+6%';
  if (entry.group === 'warna' || entry.group === 'kendaraan') return '+4%';
  return '+0%';
}

function getSpeechText(entry) {
  const raw = entry.text.trim();
  // Clean single-letter text so TTS pronounces the alphabet letter cleanly (not a word/interjection)
  if (entry.group === 'huruf' && entry.lang === 'en') {
    const ch = raw.replace(/[^A-Za-z]/g, '').toUpperCase();
    return ch;
  }
  // Keep connecting phrases without trailing punctuation pause so stitched clips flow smoothly
  if (entry.group === 'frasa' && entry.id.includes('quiz_')) {
    return raw.replace(/[.!?,]+$/, '');
  }
  if (entry.group === 'warna' || entry.group === 'kendaraan') {
    return raw.replace(/[.!?,]+$/, '');
  }
  return raw;
}

function parseArgValue(name) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length).trim() : null;
}

let cachedHasFfmpeg = null;
function hasFfmpeg() {
  if (cachedHasFfmpeg !== null) return cachedHasFfmpeg;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    cachedHasFfmpeg = true;
  } catch {
    cachedHasFfmpeg = false;
  }
  return cachedHasFfmpeg;
}

/** Trims leading/trailing dead silence & normalizes volume via ffmpeg so audio stitching is tight & loud. */
function trimAndNormalizeMp3(rawBuf, tmpPrefix) {
  if (!hasFfmpeg()) return rawBuf;
  const inFile = `${tmpPrefix}.in.mp3`;
  const outFile = `${tmpPrefix}.out.mp3`;
  try {
    fs.writeFileSync(inFile, rawBuf);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        inFile,
        '-af',
        'silenceremove=start_periods=1:start_duration=0.01:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11',
        '-ar',
        '24000',
        '-ac',
        '1',
        '-b:a',
        '48k',
        outFile,
      ],
      { stdio: 'ignore' },
    );
    const cleaned = fs.readFileSync(outFile);
    return cleaned.length > 400 ? cleaned : rawBuf;
  } catch {
    return rawBuf;
  } finally {
    try { fs.unlinkSync(inFile); } catch { /* ignore */ }
    try { fs.unlinkSync(outFile); } catch { /* ignore */ }
  }
}

async function synthesizeOnce(voiceName, text, rate) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text, { rate });
  const chunks = [];
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      try { tts.close(); } catch { /* ignore */ }
      reject(new Error('TTS stream timeout'));
    }, 15000);
    audioStream.on('data', (chunk) => chunks.push(chunk));
    audioStream.on('end', () => {
      clearTimeout(timer);
      resolve();
    });
    audioStream.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
  try { tts.close(); } catch { /* ignore */ }
  const buf = Buffer.concat(chunks);
  if (buf.length < 400) {
    throw new Error(`Audio too short (${buf.length} bytes)`);
  }
  return buf;
}

async function synthesizeWithRetry(voiceName, text, rate) {
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await synthesizeOnce(voiceName, text, rate);
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
    }
  }
  throw lastErr;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const dryRun = process.argv.includes('--dry-run');
  const force = process.argv.includes('--force');
  const groupArg = parseArgValue('group');
  const langArg = parseArgValue('lang');
  const concurrency = Math.max(1, Math.min(8, Number(parseArgValue('concurrency') || 4)));

  const groupFilter = groupArg
    ? new Set(groupArg.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
    : null;
  const langFilter = langArg
    ? new Set(langArg.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
    : null;

  const jobs = EDU_VOICE_CATALOG.filter((entry) => {
    if (entry.mode === 'tts-only') return false;
    if (groupFilter && !groupFilter.has(entry.group)) return false;
    if (langFilter && !langFilter.has(entry.lang)) return false;
    return true;
  });

  const queue = [];
  let skippedExisting = 0;

  for (const entry of jobs) {
    const outPath = path.join(OUT_DIR, entry.folder, `${entry.id}.mp3`);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 400) {
      skippedExisting += 1;
      continue;
    }
    queue.push({ entry, outPath });
  }

  if (dryRun) {
    for (const item of queue) {
      const voice = VOICE_BY_LANG[item.entry.lang] ?? VOICE_BY_LANG.en;
      console.log(`[DRY] ${item.entry.folder}/${item.entry.id}.mp3 (${voice}): "${getSpeechText(item.entry)}"`);
    }
    console.log(`Dry run complete: ${queue.length} clip(s) queued, ${skippedExisting} already exist.`);
    return;
  }

  console.log(
    `Generating ${queue.length} clip(s) with free Microsoft Edge Neural TTS (concurrency=${concurrency}, ffmpegTrim=${hasFfmpeg()}, skippedExisting=${skippedExisting})...`,
  );

  let nextIdx = 0;
  let generated = 0;
  let failed = 0;
  const failures = [];
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-tts-'));

  async function worker() {
    while (true) {
      const myIdx = nextIdx++;
      if (myIdx >= queue.length) return;
      const { entry, outPath } = queue[myIdx];
      const voice = VOICE_BY_LANG[entry.lang] ?? VOICE_BY_LANG.en;
      const text = getSpeechText(entry);
      const rate = getVoiceRate(entry);
      try {
        const rawBuf = await synthesizeWithRetry(voice, text, rate);
        const finalBuf = trimAndNormalizeMp3(rawBuf, path.join(tmpDir, `${myIdx}-${entry.id}`));
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, finalBuf);
        generated += 1;
        if (generated % 20 === 0 || generated === queue.length) {
          console.log(`[progress] ${generated}/${queue.length} generated (failed=${failed})`);
        }
      } catch (err) {
        failed += 1;
        failures.push({ id: entry.id, text, error: String(err?.message || err) });
        console.warn(`[FAIL] ${entry.folder}/${entry.id}: ${err?.message || err}`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, () => worker()));

  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }

  const synced = syncSfx(path.resolve('.'), { ensureFolders: true });
  console.log(
    `Done! generated=${generated}, skippedExisting=${skippedExisting}, failed=${failed}. manifest.json v2 ready with ${synced.totalFiles} audio file(s) across ${Object.keys(synced.folders).length} folder(s).`,
  );
  if (failures.length > 0) {
    console.warn('Failed clips:', failures);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
