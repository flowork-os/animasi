import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBufferResumeOffset,
  computeIndependentBusGains,
  formatMusicDisplayName,
  isSupportedMusicFilename,
  mergeFolderAndUploadedTracks,
  parseMusicIndex,
  resolveIndexAfterTrackRemoval,
  shouldAutoLoopSingleTrack,
} from './musicLibrary.ts';

test('isSupportedMusicFilename accepts audio formats and skips metadata files', () => {
  assert.equal(isSupportedMusicFilename('happy_beat.mp3'), true);
  assert.equal(isSupportedMusicFilename('theme song.WAV'), true);
  assert.equal(isSupportedMusicFilename('loop.ogg'), true);
  assert.equal(isSupportedMusicFilename('intro.m4a'), true);
  assert.equal(isSupportedMusicFilename('index.json'), false);
  assert.equal(isSupportedMusicFilename('README.md'), false);
  assert.equal(isSupportedMusicFilename('.hidden.mp3'), false);
  assert.equal(isSupportedMusicFilename('notes.txt'), false);
});

test('formatMusicDisplayName cleans separators and extension', () => {
  assert.equal(formatMusicDisplayName('happy_kids-beat_01.mp3'), 'happy kids beat 01');
  assert.equal(formatMusicDisplayName('/music/Lagu Ceria.ogg'), 'Lagu Ceria');
});

test('parseMusicIndex handles object and string entries with safe URL encoding', () => {
  const parsed = parseMusicIndex({
    version: 1,
    tracks: [
      {
        id: 'folder:Lagu Anak 1.mp3',
        file: 'Lagu Anak 1.mp3',
        name: 'Lagu Anak 1',
        url: '/music/Lagu%20Anak%201.mp3',
        format: 'mp3',
        sizeBytes: 1234,
      },
      'chill_beat.ogg',
      { file: 'README.md' },
      'folder_skip.txt',
      'chill_beat.ogg', // duplicate
    ],
  });
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].source, 'folder');
  assert.equal(parsed[0].url, '/music/Lagu%20Anak%201.mp3');
  assert.equal(parsed[1].name, 'chill beat');
  assert.equal(parsed[1].url, '/music/chill_beat.ogg');
});

test('mergeFolderAndUploadedTracks preserves uploaded tracks and refreshes folder tracks', () => {
  const existing = [
    { id: 'folder:old.mp3', name: 'old', url: '/music/old.mp3', source: 'folder' as const },
    { id: 'upload-1', name: 'My Upload', url: 'blob:abc', source: 'upload' as const },
  ];
  const refreshedFolder = [
    { id: 'folder:new.mp3', name: 'new', url: '/music/new.mp3', source: 'folder' as const },
  ];
  const merged = mergeFolderAndUploadedTracks(refreshedFolder, existing);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'folder:new.mp3');
  assert.equal(merged[0].source, 'folder');
  assert.equal(merged[1].id, 'upload-1');
  assert.equal(merged[1].source, 'upload');
});

test('shouldAutoLoopSingleTrack activates only for single-track looping', () => {
  assert.equal(shouldAutoLoopSingleTrack(1, true), true);
  assert.equal(shouldAutoLoopSingleTrack(1, false), false);
  assert.equal(shouldAutoLoopSingleTrack(2, true), false);
  assert.equal(shouldAutoLoopSingleTrack(0, true), false);
});

test('computeIndependentBusGains separates game and music buses and respects mute and ducking', () => {
  assert.deepEqual(
    computeIndependentBusGains({ muted: false, gameVolume: 0.3, musicVolume: 0.85, speechDucking: false }),
    { gameGain: 0.3, musicGain: 0.85 },
  );
  assert.deepEqual(
    computeIndependentBusGains({ muted: false, gameVolume: 0.7, musicVolume: 1.0, speechDucking: true }),
    { gameGain: 0.7, musicGain: 0.28 },
  );
  assert.deepEqual(
    computeIndependentBusGains({ muted: true, gameVolume: 0.9, musicVolume: 0.9, speechDucking: false }),
    { gameGain: 0, musicGain: 0 },
  );
});

test('computeBufferResumeOffset tracks pause/resume position accurately for looping and non-looping tracks', () => {
  // Normal elapsed
  assert.equal(computeBufferResumeOffset(10, 100, 125, 180, false), 35);
  // Clamps at duration when not looping
  assert.equal(computeBufferResumeOffset(170, 100, 125, 180, false), 180);
  // Wraps seamlessly when looping
  assert.equal(computeBufferResumeOffset(170, 100, 125, 180, true), 15);
  // Handles clock reset gracefully
  assert.equal(computeBufferResumeOffset(12, 50, 2, 180, false), 12);
  // Handles zero/invalid duration
  assert.equal(computeBufferResumeOffset(10, 100, 125, 0, true), 0);
});

test('resolveIndexAfterTrackRemoval keeps active track index valid', () => {
  assert.equal(resolveIndexAfterTrackRemoval(0, 0, 0), -1);
  assert.equal(resolveIndexAfterTrackRemoval(2, 0, 2), 1);
  assert.equal(resolveIndexAfterTrackRemoval(1, 2, 2), 1);
  assert.equal(resolveIndexAfterTrackRemoval(2, 2, 2), 0);
  assert.equal(resolveIndexAfterTrackRemoval(-1, 0, 2), 0);
});
