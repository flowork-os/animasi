import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { syncSfx } from './sync-sfx.mjs';
import { CATEGORY_FOLDER_MAP, VOCAL_CLIPS } from './generate-sfx-ai/clips.mjs';
import { trimAndNormalizeWav } from './generate-sfx-ai/wav.mjs';

const OUT_DIR = path.resolve('public/sfx');

async function generateWithRetry(audioAi, clip) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-tts',
        input: [
          {
            type: 'text',
            text: clip.text,
            annotations: [
              {
                type: 'speech_metadata',
                style: clip.style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: clip.lang, voice: clip.voice }],
        },
        store: false,
      });
      return res;
    } catch (err) {
      const retryHeader = err?.headers?.get?.('retry-after');
      if (err?.status === 429 && attempt < 2) {
        const waitSec = Math.min(35, Math.max(5, Number(retryHeader || 22) + 2));
        console.log(`RATE_LIMIT (wait ${waitSec}s)...`);
        await new Promise((r) => setTimeout(r, waitSec * 1000));
        continue;
      }
      throw err;
    }
  }
  return null;
}

function parseArgValue(name) {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length).trim() : null;
}

async function loadEduClips(groupFilter, langFilter) {
  const mod = await import('../src/sim/eduVoiceCatalog.ts');
  const catalog = mod.EDU_VOICE_CATALOG || [];
  return catalog
    .filter((entry) => {
      if (entry.mode === 'tts-only') return false;
      if (groupFilter && !groupFilter.has(entry.group)) return false;
      if (langFilter && !langFilter.has(entry.lang)) return false;
      return true;
    })
    .map((entry) => ({
      id: entry.id,
      subfolder: entry.folder,
      voice: entry.voice,
      lang: entry.bcp47,
      text: entry.text,
      style: entry.style,
    }));
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const skipGen = process.argv.includes('--manifest-only');
  const dryRun = process.argv.includes('--dry-run');
  const modeArg = parseArgValue('mode');
  const groupArg = parseArgValue('group');
  const langArg = parseArgValue('lang');

  const mode = modeArg || (groupArg ? 'edu' : 'aksi');
  const groupFilter = groupArg
    ? new Set(groupArg.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
    : null;
  const langFilter = langArg
    ? new Set(langArg.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
    : null;

  const jobs = [];
  if (mode === 'aksi' || mode === 'all') {
    for (const clip of VOCAL_CLIPS) {
      if (langFilter) {
        const shortLang = clip.lang.split('-')[0].toLowerCase();
        if (!langFilter.has(shortLang)) continue;
      }
      jobs.push({
        id: clip.id,
        subfolder: CATEGORY_FOLDER_MAP[clip.category] || `aksi/${clip.category}`,
        voice: clip.voice,
        lang: clip.lang,
        text: clip.text,
        style: clip.style,
      });
    }
  }
  if (mode === 'edu' || mode === 'all') {
    const eduJobs = await loadEduClips(groupFilter, langFilter);
    jobs.push(...eduJobs);
  }

  const audioAi = !skipGen && !dryRun && process.env.GEMINI_API_KEY
    ? new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        apiVersion: 'v1beta',
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      })
    : null;

  let pendingCount = 0;
  let skippedExisting = 0;
  let generatedCount = 0;

  for (const clip of jobs) {
    const folderDir = path.join(OUT_DIR, clip.subfolder);
    const fileName = `${clip.id}.wav`;
    const outPath = path.join(folderDir, fileName);
    const exists = fs.existsSync(outPath) && fs.statSync(outPath).size > 2048;
    if (exists) {
      skippedExisting += 1;
      continue;
    }
    pendingCount += 1;
    if (dryRun) {
      console.log(`[DRY] ${clip.subfolder}/${fileName} (${clip.lang}): "${clip.text}"`);
      continue;
    }
    if (!audioAi) continue;
    fs.mkdirSync(folderDir, { recursive: true });
    process.stdout.write(`Generating ${clip.subfolder}/${fileName}... `);
    try {
      const res = await generateWithRetry(audioAi, clip);
      const b64 = res?.output_audio?.data;
      if (!b64) {
        console.log('SKIP (no audio)');
        continue;
      }
      const rawBuf = Buffer.from(b64, 'base64');
      const cleanBuf = trimAndNormalizeWav(rawBuf);
      fs.writeFileSync(outPath, cleanBuf);
      generatedCount += 1;
      console.log(`OK (${Math.round(cleanBuf.length / 1024)} KB)`);
    } catch (err) {
      console.log(`STOP (${err?.status || err?.message})`);
      break;
    }
  }

  if (dryRun) {
    console.log(`Dry run complete: ${pendingCount} clip(s) queued, ${skippedExisting} already exist.`);
    return;
  }

  const synced = syncSfx(path.resolve('.'), { ensureFolders: true });
  console.log(
    `Done! generated=${generatedCount}, skippedExisting=${skippedExisting}, pendingWithoutKey=${audioAi ? 0 : pendingCount}. manifest.json v2 ready with ${synced.totalFiles} audio file(s) across ${Object.keys(synced.folders).length} folder(s).`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
