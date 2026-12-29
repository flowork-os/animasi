import assert from 'node:assert/strict';
import test from 'node:test';
import {
  THUMBNAIL_THEMES,
  formatMetadataTextFile,
  generateVsMetadata,
  generateYouTubeMetadata,
  getThumbnailTheme,
} from './youtubeStudio.ts';

test('generateYouTubeMetadata creates kid-safe localized titles, tags, and hashtags', () => {
  const idMeta = generateYouTubeMetadata({
    wordsRaw: 'ARKA,BUDI',
    lang: 'id',
    aspect: '9:16',
    presetName: 'Padang Rumput',
    durationSec: 24,
    channelName: 'Flow Kids ID',
  });
  assert.ok(idMeta.title.includes('ARKA'));
  assert.ok(idMeta.title.length <= 100);
  assert.ok(idMeta.hashtags.includes('#Shorts'));
  assert.ok(idMeta.tags.length >= 5);
  assert.equal(idMeta.thumbnailBadge, 'EJA NAMA');

  const enBirthday = generateYouTubeMetadata({
    wordsRaw: 'CAVA',
    lang: 'en',
    aspect: '16:9',
    hasBirthday: true,
    birthdayName: 'CAVA',
  });
  assert.ok(enBirthday.title.includes('Happy Birthday CAVA'));
  assert.equal(enBirthday.thumbnailBadge, 'BIRTHDAY');
  assert.equal(enBirthday.hashtags.some((h) => h.toLowerCase().includes('short')), false);
});

test('generateYouTubeMetadata supports playground theme across languages', () => {
  const meta = generateYouTubeMetadata({
    lang: 'en',
    aspect: '16:9',
    hasPlayground: true,
  });
  assert.equal(meta.thumbnailBadge, 'PLAYGROUND');
  assert.ok(meta.title.includes('Trampoline'));
});

test('formatMetadataTextFile outputs all copyable sections cleanly', () => {
  const meta = generateYouTubeMetadata({
    wordsRaw: 'DINO,STAR',
    lang: 'id',
    aspect: '16:9',
  });
  const text = formatMetadataTextFile(meta);
  assert.ok(text.includes('=== JUDUL / TITLE ==='));
  assert.ok(text.includes('=== DESKRIPSI / DESCRIPTION ==='));
  assert.ok(text.includes('=== TAGS'));
  assert.ok(text.includes(meta.title));
});

test('thumbnail themes lookup falls back cleanly', () => {
  assert.equal(THUMBNAIL_THEMES.length, 4);
  assert.equal(getThumbnailTheme('neon').id, 'neon');
});

test('generateVsMetadata creates dramatic VS Split titles and tags', () => {
  const vsId = generateVsMetadata('Ninja Katana', 'Monster Raksasa', 'id', '9:16', 'Flow Battle');
  assert.ok(vsId.title.includes('NINJA KATANA VS MONSTER RAKSASA'));
  assert.equal(vsId.thumbnailBadge, 'EPIC BATTLE');
  assert.equal(vsId.thumbnailHeadline, 'NINJA KATANA VS MONSTER RAKSASA!');
  assert.ok(vsId.hashtags.includes('#Shorts'));
  assert.ok(vsId.tags.some((t) => t.includes('vs')));
});

test('generateYouTubeMetadata generates epic battle and police chase metadata packs', () => {
  const bMeta = generateYouTubeMetadata({
    lang: 'id',
    aspect: '9:16',
    presetName: 'Gunung Berapi',
    battleActive: true,
    battleMode: 'ffa',
    heroName: 'Ninja Katana',
  });
  assert.ok(bMeta.title.includes('NINJA KATANA'));
  assert.equal(bMeta.thumbnailBadge, 'EPIC BATTLE');
  assert.ok(bMeta.hashtags.includes('#Shorts'));

  const chaseMeta = generateYouTubeMetadata({
    lang: 'id',
    aspect: '9:16',
    battleActive: true,
    battleMode: 'chase',
    heroName: 'Mobil Sport',
  });
  assert.ok(chaseMeta.title.includes('Polisi'));
  assert.equal(chaseMeta.thumbnailBadge, 'POLICE CHASE');
});
