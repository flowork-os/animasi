import test from 'node:test';
import assert from 'node:assert/strict';
import { CREATURE_SOUND_LIST, resolveCreatureSoundProfile } from './animalSoundSynth.ts';

test('CREATURE_SOUND_LIST provides 16 distinct birds, farm/pet animals, and wild animals', () => {
  assert.equal(CREATURE_SOUND_LIST.length, 16);
  const ids = new Set(CREATURE_SOUND_LIST.map((c) => c.assetId));
  assert.equal(ids.size, 16);

  const birds = CREATURE_SOUND_LIST.filter((c) => c.family === 'bird');
  const farm = CREATURE_SOUND_LIST.filter((c) => c.family === 'animal');
  const wild = CREATURE_SOUND_LIST.filter((c) => c.family === 'wild_animal');
  assert.equal(birds.length, 6);
  assert.equal(farm.length, 6);
  assert.equal(wild.length, 4);

  assert.equal(resolveCreatureSoundProfile('songbird')?.labelId, 'Burung Kicau');
  assert.equal(resolveCreatureSoundProfile('rooster')?.labelId, 'Ayam Jantan');
  assert.equal(resolveCreatureSoundProfile('duck')?.labelId, 'Bebek');
  assert.equal(resolveCreatureSoundProfile('owl')?.labelId, 'Burung Hantu');
  assert.equal(resolveCreatureSoundProfile('lion')?.labelId, 'Singa');
  assert.equal(resolveCreatureSoundProfile('elephant')?.labelId, 'Gajah');
  assert.equal(resolveCreatureSoundProfile('ambulance'), null);
});
