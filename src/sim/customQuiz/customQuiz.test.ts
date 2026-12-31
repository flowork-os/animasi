import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filterCustomItemsForMode, normalizeCustomQuizMeta } from './types.ts';

describe('customQuiz pure metadata & filtering', () => {
  it('rejects empty labels and normalizes valid entries cleanly', () => {
    assert.equal(normalizeCustomQuizMeta({ label: '   ' }), null);
    const valid = normalizeCustomQuizMeta({
      id: 'cq_actor_1',
      label: '  Iko Uwais  ',
      hint: 'Aktor laga',
      target: 'both',
      hasImage: true,
      hasAudio: true,
    });
    assert.ok(valid);
    assert.equal(valid.label, 'Iko Uwais');
    assert.equal(valid.hint, 'Aktor laga');
    assert.equal(valid.soundCue, 'CUSTOM!');
    assert.equal(valid.hasImage, true);
    assert.equal(valid.hasAudio, true);
  });

  it('filters items accurately by target mode', () => {
    const items = [
      normalizeCustomQuizMeta({ id: 'a', label: 'A', target: 'both' })!,
      normalizeCustomQuizMeta({ id: 'b', label: 'B', target: 'sound' })!,
      normalizeCustomQuizMeta({ id: 'c', label: 'C', target: 'shadow' })!,
    ];
    assert.deepEqual(filterCustomItemsForMode(items, 'sound').map((x) => x.id), ['a', 'b']);
    assert.deepEqual(filterCustomItemsForMode(items, 'shadow').map((x) => x.id), ['a', 'c']);
  });
});
