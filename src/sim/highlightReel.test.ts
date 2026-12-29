import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHighlightEvent,
  formatHighlightReelText,
  selectTopHighlights,
} from './highlightReel.ts';

test('selectTopHighlights ranks top 3 exciting events chronologically avoiding clusters', () => {
  const events = [
    createHighlightEvent('e1', 'ko', 4.0, 'KO 1', 'biasa'),
    createHighlightEvent('e2', 'parry', 12.0, 'Parry!', 'pedang beradu'),
    createHighlightEvent('e3', 'explosion', 12.5, 'Explosion!', 'dekat parry'),
    createHighlightEvent('e4', 'boss_summon', 25.0, 'Boss Summon!', 'pasukan mini'),
    createHighlightEvent('e5', 'ramming', 38.0, 'Tabrakan Keras', 'derby'),
  ];
  const top3 = selectTopHighlights(events, 3);
  assert.equal(top3.length, 3);
  assert.deepEqual(
    top3.map((e) => e.id),
    ['e1', 'e2', 'e4'],
  );
  const txt = formatHighlightReelText(top3, 'Arena Test');
  assert.ok(txt.includes('CHAPTER YOUTUBE:'));
  assert.ok(txt.includes('Boss Summon!'));
});
