import test from 'node:test';
import assert from 'node:assert/strict';
import { getModeProfile, shouldHideBackgroundMovers } from './modeSandbox.ts';
import { buildQuizPraiseInfo, buildQuizPraiseSequence } from './eduVoiceCatalog.ts';

test('editor and paused modes keep background movers visible', () => {
  const editor = getModeProfile('editor');
  const paused = getModeProfile('paused');
  assert.equal(editor.world.backgroundMovers, 'keep');
  assert.equal(shouldHideBackgroundMovers(editor), false);
  assert.equal(paused.world.backgroundMovers, 'keep');
  assert.equal(shouldHideBackgroundMovers(paused), false);
});

test('edu_quiz and edu_spell read engine, siren, and movementStep from manifests while edu_guess_sound stays isolated', () => {
  const quiz = getModeProfile('edu_quiz');
  assert.equal(quiz.world.backgroundMovers, 'keep');
  assert.equal(shouldHideBackgroundMovers(quiz), false);
  assert.equal(quiz.audio.engine, true);
  assert.equal(quiz.audio.siren, true);
  assert.equal(quiz.audio.movementStep, true);

  const spell = getModeProfile('edu_spell');
  assert.equal(shouldHideBackgroundMovers(spell), false);
  assert.equal(spell.audio.engine, true);
  assert.equal(spell.audio.siren, true);
  assert.equal(spell.audio.movementStep, true);

  const az = getModeProfile('edu_az');
  assert.equal(az.audio.engine, true);
  assert.equal(az.audio.siren, true);

  const shapes = getModeProfile('edu_shapes');
  assert.equal(shapes.audio.engine, true);
  assert.equal(shapes.audio.siren, true);

  const guess = getModeProfile('edu_guess_sound');
  assert.equal(shouldHideBackgroundMovers(guess), true);
  assert.equal(guess.audio.engine, true);
  assert.equal(guess.audio.siren, true);
  assert.equal(guess.audio.movementStep, true);
  assert.equal(guess.audio.vocalReaction, false);
});

test('buildQuizPraiseInfo names found letter, shape, number, and animal in ID and EN', () => {
  const letterId = buildQuizPraiseInfo('id', 'letter', 'o');
  assert.equal(letterId.text, 'Hebat! Ini adalah huruf O!');
  assert.equal(letterId.popupTag, 'LETTER');
  assert.equal(letterId.popupBig, 'O');
  assert.equal(letterId.targetFolder, 'edu/huruf_id/O');

  const sphereId = buildQuizPraiseInfo('id', 'shape', 'Sphere');
  assert.equal(sphereId.text, 'Hebat! Ini adalah bentuk bulat!');
  assert.equal(sphereId.popupTag, 'SHAPE');
  assert.equal(sphereId.popupBig, 'BULAT');
  assert.equal(sphereId.targetFolder, 'edu/bentuk_id/sphere');

  const starId = buildQuizPraiseInfo('id', 'shape', 'star');
  assert.equal(starId.text, 'Hebat! Ini adalah bentuk bintang!');
  assert.equal(starId.targetFolder, 'edu/bentuk_id/star');

  const numEn = buildQuizPraiseInfo('en', 'number', '5');
  assert.equal(numEn.text, 'Great job! This is number 5!');
  assert.equal(numEn.popupTag, 'NUMBER');
  assert.equal(numEn.targetFolder, 'edu/angka_en/5');

  const cowId = buildQuizPraiseInfo('id', 'animal', 'cow');
  assert.equal(cowId.text, 'Hebat! Ini adalah sapi!');
  assert.equal(cowId.popupTag, 'ANIMAL');
  assert.equal(cowId.targetFolder, 'edu/hewan/cow');

  const seq = buildQuizPraiseSequence('id', 'letter', 'O');
  assert.equal(seq.length, 2);
  assert.deepEqual(seq[0].folders, ['edu/pujian_id', 'edu/pujian_en']);
  assert.deepEqual(seq[1].folders, ['edu/huruf_id/O']);
});
