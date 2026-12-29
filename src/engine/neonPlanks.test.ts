import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NEON_BRAND_DOMAIN,
  NEON_CTA_HEADLINE,
  NEON_DEFAULT_DOMAIN_COLOR,
  buildNeonPlanksSpec,
  computeNeonPlanksLayout,
  hexToRgb,
  normalizeNeonChannelName,
  normalizeNeonColor,
  normalizeNeonDomainText,
} from './neonPlanks.ts';

test('normalizeNeonChannelName trims, uppercases, falls back cleanly, and caps length', () => {
  assert.equal(normalizeNeonChannelName(undefined), 'FLOW KIDS TV');
  assert.equal(normalizeNeonChannelName('   '), 'FLOW KIDS TV');
  assert.equal(normalizeNeonChannelName('  Aksi Mobil Channel  '), 'AKSI MOBIL CHANNEL');
  assert.equal(
    normalizeNeonChannelName('Super Ultra Mega Awesome Gaming Channel Name 12345').length,
    32,
  );
});

test('normalizeNeonDomainText preserves casing, falls back to floworkos.com, and caps length', () => {
  assert.equal(normalizeNeonDomainText(undefined), 'floworkos.com');
  assert.equal(normalizeNeonDomainText('   '), 'floworkos.com');
  assert.equal(normalizeNeonDomainText('  MyStudio.ID  '), 'MyStudio.ID');
  assert.equal(
    normalizeNeonDomainText('a-very-long-custom-domain-name-example.floworkos.com').length,
    32,
  );
});

test('normalizeNeonColor and hexToRgb validate short/full hex and reject invalid values', () => {
  assert.equal(normalizeNeonColor(undefined), NEON_DEFAULT_DOMAIN_COLOR);
  assert.equal(normalizeNeonColor('not-a-color'), NEON_DEFAULT_DOMAIN_COLOR);
  assert.equal(normalizeNeonColor('#0f8'), '#00ff88');
  assert.equal(normalizeNeonColor('#FF2BD6'), '#ff2bd6');
  assert.deepEqual(hexToRgb('#00e5ff'), { r: 0, g: 229, b: 255 });
  assert.deepEqual(hexToRgb('bad'), { r: 0, g: 229, b: 255 });
});

test('computeNeonPlanksLayout places both planks on opposite sides ahead of center within any map', () => {
  for (const size of [60, 120, 220]) {
    const { leftPlank, rightPlank } = computeNeonPlanksLayout(size);
    assert.ok(leftPlank.x < 0, `Left plank should be on -X for size ${size}`);
    assert.ok(rightPlank.x > 0, `Right plank should be on +X for size ${size}`);
    assert.equal(leftPlank.x, -rightPlank.x);
    assert.ok(leftPlank.z < 0 && rightPlank.z < 0, 'Both planks should sit ahead of arena center');
    assert.ok(Math.abs(leftPlank.x) < size / 2 && Math.abs(leftPlank.z) < size / 2);
    assert.ok(leftPlank.rotY > 0 && rightPlank.rotY < 0, 'Both planks should angle inward toward viewer');
  }
});

test('buildNeonPlanksSpec supports default and custom domain text, color, and neon glow flag', () => {
  const defaultSpec = buildNeonPlanksSpec(120, 'Bintang Turbo');
  assert.equal(defaultSpec.domainText, NEON_BRAND_DOMAIN);
  assert.equal(defaultSpec.domainText, 'floworkos.com');
  assert.equal(defaultSpec.domainGlowColor, NEON_DEFAULT_DOMAIN_COLOR);
  assert.equal(defaultSpec.neonGlowEnabled, true);
  assert.equal(defaultSpec.ctaHeadline, NEON_CTA_HEADLINE);
  assert.equal(defaultSpec.channelText, 'BINTANG TURBO');

  const customSpec = buildNeonPlanksSpec(120, 'Karya Anak', 'tokomobil.id', '#22ff88', false);
  assert.equal(customSpec.domainText, 'tokomobil.id');
  assert.equal(customSpec.domainGlowColor, '#22ff88');
  assert.equal(customSpec.neonGlowEnabled, false);
  assert.equal(customSpec.channelText, 'KARYA ANAK');
});
