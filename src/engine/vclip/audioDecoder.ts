import { analyzePcmForVClip, type VClipAudioAnalysis } from '../../sim/vclip/index.ts';

export interface DecodedVClipAudio {
  name: string;
  objectUrl: string;
  audioBuffer: AudioBuffer;
  analysis: VClipAudioAnalysis;
  isBlobUrl: boolean;
}

export interface BuiltInMusicTrack {
  id: string;
  name: string;
  url: string;
  format: string;
}

function downmixToMono(buffer: AudioBuffer): Float32Array {
  const len = buffer.length;
  const ch = buffer.numberOfChannels;
  if (ch <= 1) return buffer.getChannelData(0);
  const out = new Float32Array(len);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  for (let i = 0; i < len; i++) {
    out[i] = (left[i] + right[i]) * 0.5;
  }
  return out;
}

function stripExt(fileName: string): string {
  return fileName.replace(/\.(mp3|wav|m4a|ogg|flac|aac)$/i, '').trim() || 'Lagu Tanpa Judul';
}

function createDecodeContext(): AudioContext {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) throw new Error('Browser tidak mendukung Web Audio API untuk membaca lagu.');
  return new Ctx();
}

export async function decodeVClipAudioFile(file: File): Promise<DecodedVClipAudio> {
  const arrayBuffer = await file.arrayBuffer();
  const ctx = createDecodeContext();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const analysis = analyzePcmForVClip(downmixToMono(audioBuffer), audioBuffer.sampleRate);
    return {
      name: stripExt(file.name),
      objectUrl: URL.createObjectURL(file),
      audioBuffer,
      analysis,
      isBlobUrl: true,
    };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function decodeVClipAudioUrl(url: string, label: string): Promise<DecodedVClipAudio> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal memuat lagu contoh (${res.status}).`);
  const arrayBuffer = await res.arrayBuffer();
  const ctx = createDecodeContext();
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const analysis = analyzePcmForVClip(downmixToMono(audioBuffer), audioBuffer.sampleRate);
    return {
      name: stripExt(label),
      objectUrl: url,
      audioBuffer,
      analysis,
      isBlobUrl: false,
    };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function fetchBuiltInMusicTracks(): Promise<BuiltInMusicTrack[]> {
  try {
    const res = await fetch('/music/index.json');
    if (!res.ok) return [];
    const data = (await res.json()) as { tracks?: BuiltInMusicTrack[] };
    return Array.isArray(data.tracks) ? data.tracks : [];
  } catch {
    return [];
  }
}

/**
 * Slices a stereo/mono AudioBuffer cleanly for Auto-Clip Chorus 9:16 Shorts export.
 */
export function sliceAudioBuffer(
  source: AudioBuffer,
  startSec: number,
  endSec: number,
): AudioBuffer {
  const sr = source.sampleRate;
  const startFrame = Math.max(0, Math.floor(startSec * sr));
  const endFrame = Math.min(source.length, Math.max(startFrame + sr, Math.floor(endSec * sr)));
  const frameCount = endFrame - startFrame;
  const chCount = Math.min(2, source.numberOfChannels);
  const out = new AudioBuffer({
    length: frameCount,
    numberOfChannels: chCount,
    sampleRate: sr,
  });
  for (let c = 0; c < chCount; c++) {
    const srcData = source.getChannelData(c);
    const dstData = out.getChannelData(c);
    dstData.set(srcData.subarray(startFrame, endFrame));
    // Smooth 0.35s fade-in and 0.6s fade-out so Shorts never click/pop.
    const fadeIn = Math.min(Math.floor(sr * 0.35), Math.floor(frameCount * 0.25));
    const fadeOut = Math.min(Math.floor(sr * 0.6), Math.floor(frameCount * 0.25));
    for (let i = 0; i < fadeIn; i++) dstData[i] *= i / Math.max(1, fadeIn);
    for (let i = 0; i < fadeOut; i++) dstData[frameCount - 1 - i] *= i / Math.max(1, fadeOut);
  }
  return out;
}
