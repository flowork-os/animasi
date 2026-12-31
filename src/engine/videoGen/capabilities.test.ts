import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_CODEC_CANDIDATES, pickFirstSupportedAudioCodec } from './capabilities.ts';
import { buildVideoCodecCandidates, resolveMuxCodecLabel } from './codecCandidates.ts';

test('AUDIO_CODEC_CANDIDATES orders AAC 48k, AAC 44.1k, then Opus 48k fallback', () => {
  assert.deepEqual(AUDIO_CODEC_CANDIDATES, [
    { codec: 'mp4a.40.2', muxCodec: 'aac', sampleRate: 48_000 },
    { codec: 'mp4a.40.2', muxCodec: 'aac', sampleRate: 44_100 },
    { codec: 'opus', muxCodec: 'opus', sampleRate: 48_000 },
  ]);
});

test('pickFirstSupportedAudioCodec prefers AAC when available and falls back to Opus', () => {
  assert.deepEqual(
    pickFirstSupportedAudioCodec(AUDIO_CODEC_CANDIDATES, [true, true, true]),
    { codec: 'mp4a.40.2', muxCodec: 'aac', sampleRate: 48_000 },
  );
  assert.deepEqual(
    pickFirstSupportedAudioCodec(AUDIO_CODEC_CANDIDATES, [false, true, true]),
    { codec: 'mp4a.40.2', muxCodec: 'aac', sampleRate: 44_100 },
  );
  assert.deepEqual(
    pickFirstSupportedAudioCodec(AUDIO_CODEC_CANDIDATES, [false, false, true]),
    { codec: 'opus', muxCodec: 'opus', sampleRate: 48_000 },
  );
  assert.equal(
    pickFirstSupportedAudioCodec(AUDIO_CODEC_CANDIDATES, [false, false, false]),
    null,
  );
});

test('buildVideoCodecCandidates scales codec levels and fallbacks across 1080p, 2K, 4K, and 8K', () => {
  const hd = buildVideoCodecCandidates(1920, 1080);
  assert.equal(hd[0].codec, 'avc1.640028');
  assert.equal(hd[0].muxCodec, 'avc');

  const qhd = buildVideoCodecCandidates(2560, 1440);
  assert.equal(qhd[0].codec, 'avc1.640033');
  assert.ok(qhd.some((c) => c.muxCodec === 'av1'));
  assert.ok(qhd.some((c) => c.muxCodec === 'hevc'));

  const uhd4k = buildVideoCodecCandidates(3840, 2160);
  assert.equal(uhd4k[0].codec, 'avc1.640034');
  assert.ok(uhd4k.some((c) => c.muxCodec === 'vp9'));

  const uhd8k = buildVideoCodecCandidates(7680, 4320);
  assert.equal(uhd8k[0].codec, 'avc1.64003e');
  assert.ok(uhd8k.some((c) => c.muxCodec === 'av1'));
  assert.ok(uhd8k.some((c) => c.muxCodec === 'hevc'));

  assert.equal(resolveMuxCodecLabel('avc'), 'H.264');
  assert.equal(resolveMuxCodecLabel('av1'), 'AV1');
  assert.equal(resolveMuxCodecLabel('vp9'), 'VP9');
  assert.equal(resolveMuxCodecLabel('hevc'), 'HEVC');
});
