import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_CODEC_CANDIDATES, pickFirstSupportedAudioCodec } from './capabilities.ts';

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
