import type { VideoGenCapabilities } from '../../sim/videoGen/index.ts';

const VIDEO_CODEC_CANDIDATES = [
  'avc1.640028', // H.264 High Level 4.0 (1080p)
  'avc1.4d0028', // H.264 Main Level 4.0
  'avc1.42001f', // H.264 Baseline Level 3.1 (wide compatibility incl. Android)
];

const AUDIO_CODEC_CANDIDATES = ['mp4a.40.2']; // AAC-LC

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

  let preferredAudioCodec = '';
  if (hasAudioEncoder) {
    for (const codec of AUDIO_CODEC_CANDIDATES) {
      try {
        const check = await AudioEncoder.isConfigSupported({
          codec,
          sampleRate: 48_000,
          numberOfChannels: 2,
          bitrate: 128_000,
        });
        if (check.supported) {
          preferredAudioCodec = codec;
          break;
        }
      } catch {
        // optional audio fallback
      }
    }
  }

  return {
    supported: true,
    hasVideoEncoder: true,
    hasAudioEncoder: Boolean(preferredAudioCodec),
    hasOfflineAudio,
    preferredVideoCodec,
    preferredAudioCodec,
  };
}
