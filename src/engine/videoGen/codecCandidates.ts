import type { VideoGenMuxCodec } from '../../sim/videoGen/index.ts';

export interface VideoCodecCandidate {
  codec: string;
  muxCodec: VideoGenMuxCodec;
  label: string;
}

/**
 * Returns WebCodecs video codec candidates ordered by compatibility & pixel budget.
 * - <= 1080p: H.264 Level 4.0 -> Baseline 3.1 -> AV1 -> VP9
 * - 2K (<= 2560 long edge): H.264 Level 5.1 -> AV1 L5.0 -> VP9 L5.0 -> HEVC L5.0
 * - 4K (<= 3840 long edge): H.264 Level 5.2 -> AV1 L5.1 -> VP9 L5.1 -> HEVC L5.1
 * - 8K (> 3840 long edge): H.264 Level 6.2/6.0 -> AV1 L6.0 -> VP9 L6.0 -> HEVC L6.0
 */
export function buildVideoCodecCandidates(width: number, height: number): VideoCodecCandidate[] {
  const longEdge = Math.max(width, height);
  if (longEdge > 3840) {
    return [
      { codec: 'avc1.64003e', muxCodec: 'avc', label: 'H.264 L6.2' },
      { codec: 'avc1.64003c', muxCodec: 'avc', label: 'H.264 L6.0' },
      { codec: 'av01.0.16M.08', muxCodec: 'av1', label: 'AV1 L6.0' },
      { codec: 'av01.0.17M.08', muxCodec: 'av1', label: 'AV1 L6.1' },
      { codec: 'vp09.00.60.08', muxCodec: 'vp9', label: 'VP9 L6.0' },
      { codec: 'hvc1.1.6.L180.B0', muxCodec: 'hevc', label: 'HEVC L6.0' },
    ];
  }
  if (longEdge > 2560) {
    return [
      { codec: 'avc1.640034', muxCodec: 'avc', label: 'H.264 L5.2' },
      { codec: 'avc1.640033', muxCodec: 'avc', label: 'H.264 L5.1' },
      { codec: 'av01.0.12M.08', muxCodec: 'av1', label: 'AV1 L5.0' },
      { codec: 'av01.0.13M.08', muxCodec: 'av1', label: 'AV1 L5.1' },
      { codec: 'vp09.00.51.08', muxCodec: 'vp9', label: 'VP9 L5.1' },
      { codec: 'hvc1.1.6.L153.B0', muxCodec: 'hevc', label: 'HEVC L5.1' },
    ];
  }
  if (longEdge > 1920) {
    return [
      { codec: 'avc1.640033', muxCodec: 'avc', label: 'H.264 L5.1' },
      { codec: 'avc1.4d0033', muxCodec: 'avc', label: 'H.264 Main L5.1' },
      { codec: 'av01.0.09M.08', muxCodec: 'av1', label: 'AV1 L4.1' },
      { codec: 'av01.0.12M.08', muxCodec: 'av1', label: 'AV1 L5.0' },
      { codec: 'vp09.00.50.08', muxCodec: 'vp9', label: 'VP9 L5.0' },
      { codec: 'hvc1.1.6.L150.B0', muxCodec: 'hevc', label: 'HEVC L5.0' },
    ];
  }
  return [
    { codec: 'avc1.640028', muxCodec: 'avc', label: 'H.264 High L4.0' },
    { codec: 'avc1.4d0028', muxCodec: 'avc', label: 'H.264 Main L4.0' },
    { codec: 'avc1.42001f', muxCodec: 'avc', label: 'H.264 Base L3.1' },
    { codec: 'av01.0.08M.08', muxCodec: 'av1', label: 'AV1 L4.0' },
    { codec: 'vp09.00.40.08', muxCodec: 'vp9', label: 'VP9 L4.0' },
  ];
}

export function resolveMuxCodecLabel(muxCodec: VideoGenMuxCodec | undefined): string {
  switch (muxCodec) {
    case 'av1': return 'AV1';
    case 'vp9': return 'VP9';
    case 'hevc': return 'HEVC';
    case 'avc':
    default: return 'H.264';
  }
}
