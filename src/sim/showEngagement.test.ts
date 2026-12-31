import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEndCtaText, buildGuessPrompt, SHOW_INTRO_GUESS_SEC } from './showEngagement.ts';

test('buildGuessPrompt formats 2 contenders with Comment=Left and Like=Right', () => {
  const idPrompt = buildGuessPrompt(
    [
      { label: 'Tank Abrams', colorHex: '#f97316' },
      { label: 'Monster Truck', colorHex: '#38bdf8' },
    ],
    'id',
    'win',
  );
  assert.ok(SHOW_INTRO_GUESS_SEC >= 3.0);
  assert.match(idPrompt.title, /COBA TEBAK/i);
  assert.equal(idPrompt.choices.length, 2);
  assert.equal(idPrompt.choices[0].action, 'comment');
  assert.match(idPrompt.choices[0].badgeText, /KIRI/i);
  assert.equal(idPrompt.choices[1].action, 'like');
  assert.match(idPrompt.choices[1].badgeText, /KANAN/i);

  const enPrompt = buildGuessPrompt(
    [
      { label: 'A', colorHex: '#fff' },
      { label: 'B', colorHex: '#000' },
    ],
    'en',
    'win',
  );
  assert.match(enPrompt.choices[0].badgeText, /COMMENT/i);
  assert.match(enPrompt.choices[1].badgeText, /LIKE/i);
});

test('buildGuessPrompt formats 3+ contenders with Like / Subscribe / Comment', () => {
  const prompt = buildGuessPrompt(
    [
      { label: 'SVJ', colorHex: '#ef4444' },
      { label: 'Raptor', colorHex: '#38bdf8' },
      { label: 'G63', colorHex: '#22c55e' },
      { label: 'Bus', colorHex: '#facc15' },
    ],
    'id',
    'escape',
  );
  assert.match(prompt.title, /SELAMAT/i);
  assert.equal(prompt.choices.length, 3);
  assert.deepEqual(
    prompt.choices.map((c) => c.action),
    ['like', 'subscribe', 'comment'],
  );
  assert.equal(prompt.choices[2].badgeText, 'KOMEN');
});

test('buildEndCtaText returns Indonesian and English subscribe/follow CTA', () => {
  const id = buildEndCtaText('id');
  assert.match(id.headline, /HEBAT/i);
  assert.match(id.subline, /subscribe/i);
  const en = buildEndCtaText('en');
  assert.match(en.headline, /AWESOME/i);
  assert.match(en.subline, /subscribe/i);
});
