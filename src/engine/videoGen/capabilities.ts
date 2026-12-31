import type { VideoGenCapabilities } from '../../sim/videoGen/index.ts';

const VIDEO_CODEC_CANDIDATES = [
  'avc1.640028', // H.264 High Level 4.0 (1080p)
  'avc1.4d0028', // H.264 Main Level 4.0
  'avc1.42001f', // H.264 Baseline Level 3.1 (wide compatibility incl. Android)
];

export interface AudioCodecCandidate {
  codec: string;
  muxCodec: 'aac' | 'opus';
  sampleRate: number;
}

export const AUDIO_CODEC_CANDIDATES: readonly AudioCodecCandidate[] = [
  { codec: 'mp4a.40.2', muxCodec: 'aac', sampleRate: 48_000 },
  { codec: 'mp4a.40.2', muxCodec: 'aac', sampleRate: 44_100 },
  { codec: 'opus', muxCodec: 'opus', sampleRate: 48_000 },
];

export function pickFirstSupportedAudioCodec(
  candidates: readonly AudioCodecCandidate[],
  supportedFlags: readonly boolean[],
): AudioCodecCandidate | null {
  for (let i = 0; i < candidates.length; i++) {
    if (supportedFlags[i]) return candidates[i];
  }
  return null;
}

export async function detectVideoGenCapabilities(
  width = 1280,
  height = 720,
  fps = 30,
): Promise<VideoGenCapabilities> {
  const hasVideoEncoder = typeof window !== 'undefined' && typeof (window as unknown as { VideoEncoder?: unknown }).VideoEncoder === 'function';
  const hasAudioEncoder = typeof window !== 'undefined' && typeof (window as unknown as { AudioEncoder?: unknown }).AudioEncoder === 'function';
  const hasOfflineAudio = typeof window !== 'undefined' && (
    typeof window.OfflineAudioContext === 'function' ||
    typeof (window as unknown as { webkitOfflineAudioContext?: unknown }).webkitOfflineAudioContext === 'function'
  );

  if (!hasVideoEncoder) {
    return {
      supported: false,
      hasVideoEncoder: false,
      hasAudioEncoder,
      hasOfflineAudio,
      preferredVideoCodec: '',
      preferredAudioCodec: '',
      reason: 'Browser ini belum mendukung WebCodecs VideoEncoder. Gunakan Chrome, Edge, atau Brave versi terbaru untuk export MP4.',
    };
  }

  let preferredVideoCodec = '';
  for (const codec of VIDEO_CODEC_CANDIDATES) {
    try {
      const check = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: 3_500_000,
        framerate: fps,
      });
      if (check.supported) {
        preferredVideoCodec = codec;
        break;
      }
    } catch {
      // try next candidate
    }
  }

  if (!preferredVideoCodec) {
    return {
      supported: false,
      hasVideoEncoder: true,
      hasAudioEncoder,
      hasOfflineAudio,
      preferredVideoCodec: '',
      preferredAudioCodec: '',
      reason: `Perangkat/browser ini tidak mendukung encoding H.264 ${width}×${height}. Coba turunkan resolusi ke 720p atau gunakan Chrome/Edge desktop.`,
    };
  }

  let chosenAudio: AudioCodecCandidate | null = null;
  if (hasAudioEncoder) {
    const flags: boolean[] = [];
    for (const cand of AUDIO_CODEC_CANDIDATES) {
      let ok = false;
      try {
        const check = await AudioEncoder.isConfigSupported({
          codec: cand.codec,
          sampleRate: cand.sampleRate,
          numberOfChannels: 2,
          bitrate: 128_000,
        });
        ok = Boolean(check.supported);
      } catch {
        ok = false;
      }
      flags.push(ok);
      if (ok) break;
    }
    chosenAudio = pickFirstSupportedAudioCodec(AUDIO_CODEC_CANDIDATES.slice(0, flags.length), flags);
  }

  return {
    supported: true,
    hasVideoEncoder: true,
    hasAudioEncoder: Boolean(chosenAudio),
    hasOfflineAudio,
    preferredVideoCodec,
    preferredAudioCodec: chosenAudio?.codec ?? '',
    preferredAudioMuxCodec: chosenAudio?.muxCodec,
    preferredAudioSampleRate: chosenAudio?.sampleRate,
  };
}
