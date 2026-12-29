import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_SFX_FOLDERS,
  buildAnimalSfxKey,
  buildColorSfxKey,
  buildLetterSfxKey,
  buildNumberSfxKey,
  buildShapeSfxKey,
  getWeaponSfxFolderCandidates,
  isSupportedSfxFilename,
  normalizeSfxFolderKey,
  normalizeSfxManifest,
  pickRandomAntiRepeat,
  pickRandomIndexAntiRepeat,
} from './sfxLibrary.ts';

test('ALL_SFX_FOLDERS covers action, trucks, world, and full EN/ID education folders', () => {
  assert.ok(ALL_SFX_FOLDERS.includes('aksi/teriakan'));
  assert.ok(ALL_SFX_FOLDERS.includes('aksi/mengeluh'));
  assert.ok(ALL_SFX_FOLDERS.includes('aksi/tembakan/bazooka'));
  assert.ok(ALL_SFX_FOLDERS.includes('kendaraan/tabrakan_truk'));
  assert.ok(ALL_SFX_FOLDERS.includes('edu/huruf_id/A'));
  assert.ok(ALL_SFX_FOLDERS.includes('edu/huruf_en/Z'));
  assert.ok(ALL_SFX_FOLDERS.includes('edu/angka_id/1'));
  assert.ok(ALL_SFX_FOLDERS.includes('edu/angka_en/20'));
  assert.ok(ALL_SFX_FOLDERS.includes('edu/bentuk_id/triangle'));
  assert.ok(ALL_SFX_FOLDERS.includes('edu/warna_en/red'));
  assert.ok(ALL_SFX_FOLDERS.includes('edu/hewan/cow'));
  assert.ok(ALL_SFX_FOLDERS.includes('edu/pujian_id'));
  assert.equal(new Set(ALL_SFX_FOLDERS).size, ALL_SFX_FOLDERS.length, 'no duplicate folders');
});

test('isSupportedSfxFilename accepts audio extensions and ignores metadata files', () => {
  assert.equal(isSupportedSfxFilename('scream_01.wav'), true);
  assert.equal(isSupportedSfxFilename('boom.MP3'), true);
  assert.equal(isSupportedSfxFilename('huruf_a.ogg'), true);
  assert.equal(isSupportedSfxFilename('manifest.json'), false);
  assert.equal(isSupportedSfxFilename('README.md'), false);
  assert.equal(isSupportedSfxFilename('.hidden.wav'), false);
  assert.equal(isSupportedSfxFilename('notes.txt'), false);
});

test('normalizeSfxManifest supports both v2 folder maps and legacy flat aliases', () => {
  const v2 = normalizeSfxManifest({
    version: 2,
    totalFiles: 2,
    folders: {
      'aksi/teriakan': ['/sfx/aksi/teriakan/a.wav', '/sfx/aksi/teriakan/b.wav'],
    },
  });
  assert.equal(v2.totalFiles, 2);
  assert.deepEqual(v2.folders['aksi/teriakan'], ['/sfx/aksi/teriakan/a.wav', '/sfx/aksi/teriakan/b.wav']);

  const legacy = normalizeSfxManifest({
    scream: ['/sfx/scream_01.wav'],
    groan: ['/sfx/groan_01.wav'],
  });
  assert.equal(legacy.totalFiles, 2);
  assert.equal(normalizeSfxFolderKey('scream'), 'aksi/teriakan');
  assert.deepEqual(legacy.folders['aksi/teriakan'], ['/sfx/scream_01.wav']);
  assert.deepEqual(legacy.folders['aksi/mengeluh'], ['/sfx/groan_01.wav']);
});

test('pickRandomAntiRepeat and pickRandomIndexAntiRepeat never repeat consecutive clips when length > 1', () => {
  const pool = ['a.wav', 'b.wav', 'c.wav'];
  assert.equal(pickRandomAntiRepeat([], null), null);
  assert.equal(pickRandomAntiRepeat(['only.wav'], 'only.wav'), 'only.wav');
  for (let i = 0; i < 30; i++) {
    const picked = pickRandomAntiRepeat(pool, 'b.wav', () => (i % 10) / 10);
    assert.notEqual(picked, 'b.wav');
  }
  for (let i = 0; i < 20; i++) {
    const idx = pickRandomIndexAntiRepeat(3, 1, () => (i % 10) / 10);
    assert.notEqual(idx, 1);
    assert.ok(idx >= 0 && idx < 3);
  }
});

test('edu & weapon folder key builders produce clean predictable paths', () => {
  assert.equal(buildLetterSfxKey('b', 'id'), 'edu/huruf_id/B');
  assert.equal(buildNumberSfxKey(25, 'en'), 'edu/angka_en/20');
  assert.equal(buildShapeSfxKey('Star', 'id'), 'edu/bentuk_id/star');
  assert.equal(buildColorSfxKey('Blue', 'en'), 'edu/warna_en/blue');
  assert.equal(buildAnimalSfxKey('Cow'), 'edu/hewan/cow');
  assert.deepEqual(getWeaponSfxFolderCandidates('sniper_rail'), ['aksi/tembakan/sniper', 'aksi/tembakan']);
  assert.deepEqual(getWeaponSfxFolderCandidates('dual_mg'), ['aksi/tembakan/mg', 'aksi/tembakan']);
});
