import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { syncSfx } from './sync-sfx.mjs';

const OUT_DIR = path.resolve('public/sfx');

const CATEGORY_FOLDER_MAP = {
  scream: 'aksi/teriakan',
  groan: 'aksi/mengeluh',
  rage: 'aksi/marah',
  yelp: 'aksi/kaget',
  cheer: 'aksi/sorak',
  blast: 'aksi/reaksi_ledakan',
};

/**
 * Clean, monetization-safe, ultra-expressive dramatic human vocalizations
 * generated via Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`) as real WAV files.
 * Played via Web Audio AudioBufferSourceNode so 100% are captured in Shorts/YT recordings!
 */
const VOCAL_CLIPS = [
  // SCREAM (KO / flying / explosion panic)
  {
    id: 'scream_01',
    category: 'scream',
    voice: 'Fenrir',
    lang: 'en-US',
    text: '<gasp> AAAAAAGGGHHH! NOOOOO!',
    style: 'Panicked dramatic action movie scream as a car explodes nearby, intense and punchy, very short burst',
  },
  {
    id: 'scream_02',
    category: 'scream',
    voice: 'Puck',
    lang: 'en-US',
    text: 'WHOAAAA! AAAAAAHHH!',
    style: 'Frantic cartoon action yelp turning into a falling scream, loud and energetic, short',
  },
  {
    id: 'scream_03',
    category: 'scream',
    voice: 'Kore',
    lang: 'en-US',
    text: '<gasp> AAAAAAHH! OH NO!',
    style: 'Startled high-energy scream reacting to a sudden massive blast, short and vivid',
  },
  {
    id: 'scream_04',
    category: 'scream',
    voice: 'Charon',
    lang: 'id-ID',
    text: 'AAAAAHHH! TOLOOOONG!',
    style: 'Teriakan panik dramatis film aksi saat ledakan besar, sangat ekspresif, pendek',
  },

  // GROAN (complaining / knocked out / heavy damage)
  {
    id: 'groan_01',
    category: 'groan',
    voice: 'Fenrir',
    lang: 'en-US',
    text: '<groan> UUUUGGGHHH... no way!',
    style: 'Heavy exhausted groan of pain and frustration after getting slammed hard, dramatic, short',
  },
  {
    id: 'groan_02',
    category: 'groan',
    voice: 'Charon',
    lang: 'id-ID',
    text: '<groan> ADUUUHH... sakit banget!',
    style: 'Erangan mengeluh kesakitan setelah tertabrak keras, sangat realistis dan ekspresif, pendek',
  },
  {
    id: 'groan_03',
    category: 'groan',
    voice: 'Puck',
    lang: 'en-US',
    text: '<groan> OOOOHHH... seriously?!',
    style: 'Comedic frustrated groan complaining after getting hit in a wild battle, punchy and short',
  },

  // RAGE (boss roar / angry counterattack / heavy fire)
  {
    id: 'rage_01',
    category: 'rage',
    voice: 'Fenrir',
    lang: 'en-US',
    text: '<grunt> GRRRAAAAAHHH! TAKE THAT!',
    style: 'Fierce booming action villain battle shout, aggressive and thunderous, short',
  },
  {
    id: 'rage_02',
    category: 'rage',
    voice: 'Charon',
    lang: 'id-ID',
    text: '<grunt> HAAAAAHH! AWAS KAU!',
    style: 'Teriakan marah menggelegar bos monster saat menyerang, garang dan bertenaga, pendek',
  },
  {
    id: 'rage_03',
    category: 'rage',
    voice: 'Fenrir',
    lang: 'en-US',
    text: 'RAAAAAGGGHHH!',
    style: 'Raw guttural monster battle roar, powerful and intimidating, short burst',
  },

  // YELP (sudden hit / crash / close call)
  {
    id: 'yelp_01',
    category: 'yelp',
    voice: 'Puck',
    lang: 'en-US',
    text: '<gasp> WHOA! OUCH!',
    style: 'Sharp sudden impact reaction yelp when struck or bumping hard, fast and loud',
  },
  {
    id: 'yelp_02',
    category: 'yelp',
    voice: 'Zephyr',
    lang: 'id-ID',
    text: '<gasp> WADUH! KAGET!',
    style: 'Teriakan kaget spontan dan lucu saat hampir meledak, cepat dan keras',
  },
  {
    id: 'yelp_03',
    category: 'yelp',
    voice: 'Kore',
    lang: 'en-US',
    text: '<gasp> YIKES! WATCH OUT!',
    style: 'Urgent energetic dodge reaction shout, crisp and expressive, very short',
  },

  // CHEER (KO scored / victory / air drop / word complete)
  {
    id: 'cheer_01',
    category: 'cheer',
    voice: 'Puck',
    lang: 'en-US',
    text: 'WOO-HOO! YESSSS!',
    style: 'Hyped gaming streamer victory shout after scoring an epic explosion knockout, energetic and loud',
  },
  {
    id: 'cheer_02',
    category: 'cheer',
    voice: 'Zephyr',
    lang: 'id-ID',
    text: 'MANTAAAP! BOOM!',
    style: 'Sorakan penuh semangat dan bangga saat berhasil menghancurkan lawan, keras dan ceria',
  },
  {
    id: 'cheer_03',
    category: 'cheer',
    voice: 'Kore',
    lang: 'en-US',
    text: 'OH YEAH! <laugh> GOTCHA!',
    style: 'Excited playful triumph cheer after a cool hit, bright and punchy, short',
  },

  // EXPLOSION REACTION (specifically triggered right as big blasts go off!)
  {
    id: 'blast_react_01',
    category: 'blast',
    voice: 'Fenrir',
    lang: 'en-US',
    text: 'BOOOM! WHOAAAA!',
    style: 'Hyped booming action announcer shout during a massive fiery explosion, huge energy, short',
  },
  {
    id: 'blast_react_02',
    category: 'blast',
    voice: 'Charon',
    lang: 'id-ID',
    text: 'DUAAARR! GILA!',
    style: 'Teriakan heboh penuh adrenalin tepat saat ledakan dahsyat terjadi, keras dan dramatis, pendek',
  },
];

/**
 * Parses a standard 16-bit mono PCM WAV buffer, trims leading/trailing silence,
 * peak-normalizes to -0.8 dBFS so every clip sounds loud & punchy, and writes a clean WAV.
 */
function trimAndNormalizeWav(wavBuf) {
  if (wavBuf.length < 44 || wavBuf.toString('ascii', 0, 4) !== 'RIFF') {
    return wavBuf;
  }
  const channels = wavBuf.readUInt16LE(22);
  const sampleRate = wavBuf.readUInt32LE(24);
  const bitsPerSample = wavBuf.readUInt16LE(34);
  if (bitsPerSample !== 16 || channels < 1) {
    return wavBuf;
  }
  // Locate 'data' subchunk safely
  let offset = 12;
  let dataStart = -1;
  let dataSize = 0;
  while (offset + 8 <= wavBuf.length) {
    const id = wavBuf.toString('ascii', offset, offset + 4);
    const size = wavBuf.readUInt32LE(offset + 4);
    if (id === 'data') {
      dataStart = offset + 8;
      dataSize = Math.min(size, wavBuf.length - dataStart);
      break;
    }
    offset += 8 + size;
  }
  if (dataStart < 0 || dataSize <= 0) return wavBuf;

  const sampleCount = Math.floor(dataSize / 2);
  const samples = new Int16Array(sampleCount);
  let peak = 0;
  for (let i = 0; i < sampleCount; i++) {
    const v = wavBuf.readInt16LE(dataStart + i * 2);
    samples[i] = v;
    const av = Math.abs(v);
    if (av > peak) peak = av;
  }
  if (peak < 200) return wavBuf;

  const threshold = Math.max(320, Math.floor(peak * 0.035));
  let start = 0;
  while (start < sampleCount && Math.abs(samples[start]) < threshold) start++;
  let end = sampleCount - 1;
  while (end > start && Math.abs(samples[end]) < threshold) end--;

  // Small safety pad (20ms head, 45ms tail)
  const padStart = Math.max(0, start - Math.floor(sampleRate * 0.02) * channels);
  const padEnd = Math.min(sampleCount - 1, end + Math.floor(sampleRate * 0.045) * channels);
  const trimmedLen = Math.max(1, padEnd - padStart + 1);
  const targetPeak = 30000; // ~ -0.76 dBFS loud & punchy without clipping
  const gain = Math.min(4.5, targetPeak / peak);

  const outDataSize = trimmedLen * 2;
  const out = Buffer.alloc(44 + outDataSize);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + outDataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); // PCM
  out.writeUInt16LE(channels, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * channels * 2, 28);
  out.writeUInt16LE(channels * 2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(outDataSize, 40);

  for (let i = 0; i < trimmedLen; i++) {
    const scaled = Math.round(samples[padStart + i] * gain);
    out.writeInt16LE(Math.max(-32767, Math.min(32767, scaled)), 44 + i * 2);
  }
  return out;
}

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
