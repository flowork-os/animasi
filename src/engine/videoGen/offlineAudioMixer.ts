import { buildMusicDuckWindows, sanitizeAudioCuesForDuration, type AudioCueEvent } from '../../sim/videoGen/index.ts';

const SAMPLE_RATE = 48_000;
const CHANNELS = 2;

async function decodeUrl(
  ctx: OfflineAudioContext,
  url: string,
  cache: Map<string, AudioBuffer | null>,
): Promise<AudioBuffer | null> {
  if (cache.has(url)) return cache.get(url) ?? null;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      cache.set(url, null);
      return null;
    }
    const raw = await res.arrayBuffer();
    const buf = await ctx.decodeAudioData(raw.slice(0));
    cache.set(url, buf);
    return buf;
  } catch {
    cache.set(url, null);
    return null;
  }
}

export interface OfflineMixOptions {
  durationSec: number;
  cues: readonly AudioCueEvent[];
  musicUrl?: string;
  musicVolume?: number;
  sampleRate?: number;
}

/**
 * Renders background music (auto-looped + ducked smoothly during narration)
 * together with timestamped MP3/WAV edu voice & SFX cues into a single stereo AudioBuffer.
 */
export async function renderOfflineAudioMix(opts: OfflineMixOptions): Promise<AudioBuffer | null> {
  const Ctor = window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!Ctor) return null;

  const sampleRate = opts.sampleRate ?? SAMPLE_RATE;
  const length = Math.max(1, Math.ceil(opts.durationSec * sampleRate));
  const ctx = new Ctor(CHANNELS, length, sampleRate);
  const cache = new Map<string, AudioBuffer | null>();
  const cues = sanitizeAudioCuesForDuration(opts.cues, opts.durationSec);
  const duckWindows = buildMusicDuckWindows(cues, 0.22, 1.15);

  if (opts.musicUrl) {
    const musicBuf = await decodeUrl(ctx, opts.musicUrl, cache);
    if (musicBuf) {
      const musicGain = ctx.createGain();
      const baseVol = opts.musicVolume ?? 0.34;
      const fadeStart = Math.max(0, opts.durationSec - 1.2);
      musicGain.gain.setValueAtTime(baseVol, 0);
      for (const dw of duckWindows) {
        if (dw.startSec >= fadeStart) continue;
        const duckEnd = Math.min(fadeStart, dw.endSec);
        musicGain.gain.setValueAtTime(baseVol, Math.max(0, dw.startSec));
        musicGain.gain.linearRampToValueAtTime(baseVol * dw.gain, Math.min(fadeStart, dw.startSec + 0.08));
        musicGain.gain.setValueAtTime(baseVol * dw.gain, duckEnd);
        musicGain.gain.linearRampToValueAtTime(baseVol, Math.min(fadeStart, duckEnd + 0.14));
      }
      // Gentle fade out in final 1.2s
      musicGain.gain.setValueAtTime(baseVol, fadeStart);
      musicGain.gain.linearRampToValueAtTime(0, opts.durationSec);
      musicGain.connect(ctx.destination);

      const src = ctx.createBufferSource();
      src.buffer = musicBuf;
      src.loop = true;
      src.connect(musicGain);
      src.start(0);
      src.stop(opts.durationSec);
    }
  }

  for (const cue of cues) {
    const buf = await decodeUrl(ctx, cue.url, cache);
    if (!buf) continue;
    const g = ctx.createGain();
    g.gain.value = cue.volume;
    g.connect(ctx.destination);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(g);
    src.start(cue.startTimeSec);
  }

  return await ctx.startRendering();
}
