import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EDU_VOICE_CATALOG,
  buildBirthdayGenericFolders,
  buildColoredVehicleSequence,
  buildGarageSortSequence,
  buildQuizPromptSequence,
  buildRescueActFolders,
  resolveSfxColorKey,
  shouldAllowTtsFallback,
} from './eduVoiceCatalog.ts';
import { ALL_SFX_FOLDERS } from './sfxLibrary.ts';

test('EDU_VOICE_CATALOG has unique IDs, valid folders registered in ALL_SFX_FOLDERS, and non-empty text', () => {
  const seenIds = new Set<string>();
  const folderSet = new Set(ALL_SFX_FOLDERS);

  assert.ok(EDU_VOICE_CATALOG.length >= 180);
  for (const entry of EDU_VOICE_CATALOG) {
    assert.equal(seenIds.has(entry.id), false, `duplicate id: ${entry.id}`);
    seenIds.add(entry.id);
    assert.ok(entry.text.trim().length > 0, `empty text for ${entry.id}`);
    assert.ok(entry.style.trim().length > 0, `empty style for ${entry.id}`);
    assert.ok(
      folderSet.has(entry.folder),
      `folder ${entry.folder} for ${entry.id} is missing from ALL_SFX_FOLDERS`,
    );
  }
});

test('buildColoredVehicleSequence orders EN as [color, vehicle] and ID as [vehicle, color]', () => {
  const en = buildColoredVehicleSequence('dump_truck', '#3b82f6', 'en');
  assert.equal(en.length, 2);
  assert.equal(en[0].folders[0], 'edu/warna_en/blue');
  assert.equal(en[1].folders[0], 'edu/kendaraan_en/dump_truck');

  const id = buildColoredVehicleSequence('dump_truck', '#3b82f6', 'id');
  assert.equal(id.length, 2);
  assert.equal(id[0].folders[0], 'edu/kendaraan_id/dump_truck');
  assert.equal(id[1].folders[0], 'edu/warna_id/blue');

  const unknownVehicle = buildColoredVehicleSequence('custom_obj', '#ef4444', 'en');
  assert.equal(unknownVehicle.length, 1);
  assert.equal(unknownVehicle[0].folders[0], 'edu/warna_en/red');
});

test('buildGarageSortSequence stitches color + garage_join only when matched', () => {
  const matchedEn = buildGarageSortSequence('#22c55e', true, 'en');
  assert.equal(matchedEn.length, 2);
  assert.equal(matchedEn[0].folders[0], 'edu/warna_en/green');
  assert.equal(matchedEn[1].folders[0], 'edu/frasa_en/garage_join');

  const unmatchedId = buildGarageSortSequence('#facc15', false, 'id');
  assert.equal(unmatchedId.length, 1);
  assert.equal(unmatchedId[0].folders[0], 'edu/warna_id/yellow');
});

test('buildQuizPromptSequence reuses existing letter, number, shape, and animal folders', () => {
  const letter = buildQuizPromptSequence('letter', 'B', 'id');
  assert.deepEqual(letter.map((s) => s.folders[0]), ['edu/frasa_id/quiz_letter', 'edu/huruf_id/B']);

  const num = buildQuizPromptSequence('number', '12', 'en');
  assert.deepEqual(num.map((s) => s.folders[0]), ['edu/frasa_en/quiz_number', 'edu/angka_en/12']);

  const shape = buildQuizPromptSequence('shape', 'Star', 'id');
  assert.deepEqual(shape.map((s) => s.folders[0]), ['edu/frasa_id/quiz_shape', 'edu/bentuk_id/star']);

  const animal = buildQuizPromptSequence('animal', 'cow', 'en');
  assert.deepEqual(animal.map((s) => s.folders[0]), ['edu/frasa_en/quiz_animal', 'edu/hewan/cow']);
});

test('buildRescueActFolders and buildBirthdayGenericFolders resolve expected folders', () => {
  assert.equal(buildRescueActFolders(0, 'en')[0], 'edu/frasa_en/rescue_1');
  assert.equal(buildRescueActFolders(2, 'id')[0], 'edu/frasa_id/rescue_3');
  assert.equal(buildRescueActFolders(99, 'en')[0], 'edu/frasa_en/rescue_3');

  assert.equal(buildBirthdayGenericFolders('id')[0], 'edu/ultah_generik_id');
  assert.equal(buildBirthdayGenericFolders('en')[0], 'edu/ultah_generik_en');
});

test('resolveSfxColorKey maps hex and aliases to canonical color keys', () => {
  assert.equal(resolveSfxColorKey('#ef4444'), 'red');
  assert.equal(resolveSfxColorKey('purple'), 'purple');
  assert.equal(resolveSfxColorKey('#f97316'), 'orange');
  assert.equal(resolveSfxColorKey('#f59e0b'), 'yellow');
});

test('shouldAllowTtsFallback respects Mode Tempur and Rekam Aman (No-TTS)', () => {
  assert.equal(shouldAllowTtsFallback({ mode: 'clip', ttsSuppressed: false, safeRecordNoTts: false }), true);
  assert.equal(shouldAllowTtsFallback({ mode: 'tts-only', ttsSuppressed: false, safeRecordNoTts: false }), true);
  assert.equal(shouldAllowTtsFallback({ mode: 'clip', ttsSuppressed: true, safeRecordNoTts: false }), false);
  assert.equal(shouldAllowTtsFallback({ mode: 'tts-only', ttsSuppressed: true, safeRecordNoTts: false }), false);
  assert.equal(shouldAllowTtsFallback({ mode: 'clip', ttsSuppressed: false, safeRecordNoTts: true }), false);
  assert.equal(shouldAllowTtsFallback({ mode: 'hybrid', ttsSuppressed: false, safeRecordNoTts: true }), false);
});
