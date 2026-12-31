import type { VideoGenCapabilities, VideoGenMuxCodec } from '../../sim/videoGen/index.ts';
import { buildVideoCodecCandidates, type VideoCodecCandidate } from './codecCandidates.ts';
import { supportsFileSystemStreaming } from './streamTarget.ts';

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

function estimateProbeBitrate(width: number, height: number): number {
  const longEdge = Math.max(width, height);
  if (longEdge > 3840) return 65_000_000;
  if (longEdge > 2560) return 28_000_000;
  if (longEdge > 1920) return 14_000_000;
  if (longEdge > 1280) return 6_500_000;
  return 3_200_000;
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
  const supportsFileStream = supportsFileSystemStreaming();

  if (!hasVideoEncoder) {
    return {
      supported: false,
      hasVideoEncoder: false,
      hasAudioEncoder,
      hasOfflineAudio,
      preferredVideoCodec: '',
      preferredAudioCodec: '',
      supportsFileStream,
      reason: 'Browser ini belum mendukung WebCodecs VideoEncoder. Gunakan Chrome, Edge, atau Brave versi terbaru untuk export MP4.',
    };
  }

  const probeBitrate = estimateProbeBitrate(width, height);
  const candidates = buildVideoCodecCandidates(width, height);
  let chosenVideo: VideoCodecCandidate | null = null;
  for (const cand of candidates) {
    try {
      const check = await VideoEncoder.isConfigSupported({
        codec: cand.codec,
        width,
        height,
        bitrate: probeBitrate,
        framerate: fps,
      });
      if (check.supported) {
        chosenVideo = cand;
        break;
      }
    } catch {
      // try next candidate
    }
  }

  if (!chosenVideo) {
    const longEdge = Math.max(width, height);
    const hint = longEdge > 3840
      ? 'Encoder perangkat ini belum mendukung 8K (butuh GPU AV1/HEVC/H.264 L6). Coba 4K atau 2K.'
      : longEdge > 2560
        ? 'Encoder perangkat ini belum mendukung 4K. Coba turunkan ke 2K atau 1080p.'
        : longEdge > 1920
          ? 'Encoder perangkat ini belum mendukung 2K. Coba turunkan ke 1080p atau 720p.'
          : 'Coba turunkan resolusi ke 720p atau gunakan Chrome/Edge desktop.';
    return {
      supported: false,
      hasVideoEncoder: true,
      hasAudioEncoder,
      hasOfflineAudio,
      preferredVideoCodec: '',
      preferredAudioCodec: '',
      supportsFileStream,
      reason: `Perangkat/browser ini tidak mendukung encoding video ${width}×${height}. ${hint}`,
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
    preferredVideoCodec: chosenVideo.codec,
    preferredVideoMuxCodec: chosenVideo.muxCodec as VideoGenMuxCodec,
    preferredAudioCodec: chosenAudio?.codec ?? '',
    preferredAudioMuxCodec: chosenAudio?.muxCodec,
    preferredAudioSampleRate: chosenAudio?.sampleRate,
    supportsFileStream,
  };
}
