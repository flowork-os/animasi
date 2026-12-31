import { ArrayBufferTarget, FileSystemWritableFileStreamTarget, Muxer } from 'mp4-muxer';
import type { VideoGenCapabilities, VideoGenMuxCodec, VideoGenPlan } from '../../sim/videoGen/index.ts';

export interface Mp4EncoderSession {
  storageMode: 'stream' | 'memory';
  addCanvasFrame: (canvas: HTMLCanvasElement, frameIndex: number) => Promise<void>;
  encodeAudioBuffer: (audioBuffer: AudioBuffer) => Promise<void>;
  finalize: () => Promise<Blob | null>;
  abort: () => Promise<void>;
}

/**
 * Encodes canvas frames (H.264 / AV1 / VP9 / HEVC) + optional stereo AudioBuffer (AAC/Opus)
 * directly to disk via `FileSystemWritableFileStreamTarget` (flat RAM for long 1080p/2K/4K/8K MP4s)
 * or falls back cleanly to an in-memory `ArrayBufferTarget` Blob download.
 */
export function createMp4EncoderSession(
  plan: VideoGenPlan,
  caps: VideoGenCapabilities,
  withAudio: boolean,
  writableStream?: FileSystemWritableFileStream | null,
): Mp4EncoderSession {
  const isStreaming = Boolean(writableStream);
  const streamTarget = writableStream
    ? new FileSystemWritableFileStreamTarget(writableStream, { chunkSize: 1024 * 1024 })
    : null;
  const memTarget = streamTarget ? null : new ArrayBufferTarget();
  const target = streamTarget ?? memTarget!;

  const useAudio = withAudio && caps.hasAudioEncoder && Boolean(caps.preferredAudioCodec);
  const videoMuxCodec: VideoGenMuxCodec = caps.preferredVideoMuxCodec ?? 'avc';
  const audioMuxCodec: 'aac' | 'opus' = caps.preferredAudioMuxCodec ?? (caps.preferredAudioCodec === 'opus' ? 'opus' : 'aac');
  const audioSampleRate = caps.preferredAudioSampleRate ?? 48_000;

  const muxer = new Muxer({
    target,
    video: {
      codec: videoMuxCodec,
      width: plan.width,
      height: plan.height,
    },
    ...(useAudio
      ? {
          audio: {
            codec: audioMuxCodec,
            sampleRate: audioSampleRate,
            numberOfChannels: 2,
          },
        }
      : {}),
    fastStart: isStreaming ? 'fragmented' : 'in-memory',
  });

  let encoderError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { encoderError = e instanceof Error ? e : new Error(String(e)); },
  });
  videoEncoder.configure({
    codec: caps.preferredVideoCodec,
    width: plan.width,
    height: plan.height,
    bitrate: plan.videoBitrateBps,
    framerate: plan.fps,
    latencyMode: 'quality',
  });

  const audioEncoder = useAudio
    ? new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (e) => { encoderError = e instanceof Error ? e : new Error(String(e)); },
      })
    : null;
  if (audioEncoder) {
    audioEncoder.configure({
      codec: caps.preferredAudioCodec,
      sampleRate: audioSampleRate,
      numberOfChannels: 2,
      bitrate: 128_000,
    });
  }

  const frameDurationUs = Math.round(1_000_000 / plan.fps);
  const keyFrameInterval = plan.fps * 2;
  const maxQueue = Math.max(plan.width, plan.height) >= 3840 ? 4 : 8;

  const addCanvasFrame = async (canvas: HTMLCanvasElement, frameIndex: number) => {
    if (encoderError) throw encoderError;
    const timestamp = frameIndex * frameDurationUs;
    const frame = new VideoFrame(canvas, { timestamp, duration: frameDurationUs });
    try {
      videoEncoder.encode(frame, { keyFrame: frameIndex % keyFrameInterval === 0 });
    } finally {
      frame.close();
    }
    while (videoEncoder.encodeQueueSize > maxQueue) {
      await new Promise((r) => setTimeout(r, 4));
    }
  };

  const encodeAudioBuffer = async (audioBuffer: AudioBuffer) => {
    if (!audioEncoder) return;
    if (encoderError) throw encoderError;
    const channels = Math.min(2, audioBuffer.numberOfChannels);
    const left = audioBuffer.getChannelData(0);
    const right = channels > 1 ? audioBuffer.getChannelData(1) : left;
    const chunkSamples = audioMuxCodec === 'opus' ? 960 : 4096;
    const total = audioBuffer.length;

    for (let offset = 0; offset < total; offset += chunkSamples) {
      if (encoderError) throw encoderError;
      const len = Math.min(chunkSamples, total - offset);
      const planar = new Float32Array(len * 2);
      planar.set(left.subarray(offset, offset + len), 0);
      planar.set(right.subarray(offset, offset + len), len);
      const data = new AudioData({
        format: 'f32-planar',
        sampleRate: audioBuffer.sampleRate,
        numberOfFrames: len,
        numberOfChannels: 2,
        timestamp: Math.round((offset / audioBuffer.sampleRate) * 1_000_000),
        data: planar,
      });
      try {
        audioEncoder.encode(data);
      } finally {
        data.close();
      }
      if (audioEncoder.encodeQueueSize > 16) {
        await new Promise((r) => setTimeout(r, 2));
      }
    }
  };

  const finalize = async (): Promise<Blob | null> => {
    if (encoderError) throw encoderError;
    await videoEncoder.flush();
    videoEncoder.close();
    if (audioEncoder) {
      await audioEncoder.flush();
      audioEncoder.close();
    }
    if (encoderError) throw encoderError;
    muxer.finalize();
    if (writableStream) {
      await writableStream.close();
      return null;
    }
    return new Blob([memTarget!.buffer], { type: 'video/mp4' });
  };

  const abort = async () => {
    try { if (videoEncoder.state !== 'closed') videoEncoder.close(); } catch { /* noop */ }
    try { if (audioEncoder && audioEncoder.state !== 'closed') audioEncoder.close(); } catch { /* noop */ }
    if (writableStream) {
      try { await writableStream.abort(); } catch { /* noop */ }
    }
  };

  return {
    storageMode: isStreaming ? 'stream' : 'memory',
    addCanvasFrame,
    encodeAudioBuffer,
    finalize,
    abort,
  };
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}
