import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_AUTO_EDU_SINGLE_MODES,
  buildBalancedAnswerSlots,
  computeDiversityScore,
  createSeededRng,
  EpisodeHistoryLedger,
  generateBatchEpisodeQueue,
  generateUniqueEpisodeSpec,
  MODE_MAP_POOLS,
  shuffleWithRng,
  type EpisodeFingerprint,
} from './eduAutoDirector.ts';

test('seeded PRNG and Fisher-Yates shuffle are strictly deterministic', () => {
  const a = createSeededRng(123456);
  const b = createSeededRng(123456);
  for (let i = 0; i < 10; i++) {
    assert.equal(a(), b());
  }
  const source = [1, 2, 3, 4, 5, 6, 7, 8];
  const s1 = shuffleWithRng(source, createSeededRng(42));
  const s2 = shuffleWithRng(source, createSeededRng(42));
  assert.deepEqual(s1, s2);
  assert.deepEqual([...s1].sort((x, y) => x - y), source);
});

test('balanced answer slots avoid repeating same slot back-to-back', () => {
  const slots = buildBalancedAnswerSlots(12, 3, createSeededRng(99));
  assert.equal(slots.length, 12);
  for (let i = 1; i < slots.length; i++) {
    assert.notEqual(slots[i], slots[i - 1], `Repeated consecutive slot at index ${i}`);
  }
});

test('100 consecutive generated episodes stay unique with zero duplicate fingerprints', () => {
  const history: EpisodeFingerprint[] = [];
  const hashes = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const mode = ALL_AUTO_EDU_SINGLE_MODES[i % ALL_AUTO_EDU_SINGLE_MODES.length];
    const ep = generateUniqueEpisodeSpec({
      mode,
      format: i % 2 === 0 ? 'short_9_16' : 'long_16_9',
      lang: i % 3 === 0 ? 'en' : 'id',
      baseSeed: 1000 + i * 7919,
      history,
      nowMs: 1_700_000_000_000 + i * 1000,
    });
    assert.ok(!hashes.has(ep.fingerprint.hash), `Duplicate hash at episode ${i}`);
    hashes.add(ep.fingerprint.hash);
    if (history.length > 0) {
      const score = computeDiversityScore(ep.fingerprint, history[history.length - 1]);
      assert.ok(score >= 4, `Expected diversity >= 4, got ${score} at episode ${i}`);
    }
    assert.ok(MODE_MAP_POOLS[mode].includes(ep.mapId), `Map ${ep.mapId} not valid for mode ${mode}`);
    history.push(ep.fingerprint);
  }
  assert.equal(hashes.size, 100);
});

test('marathon batch queue produces unique episodes covering all 5 edu modes', () => {
  const queue = generateBatchEpisodeQueue(8, {
    mode: 'marathon',
    format: 'long_16_9',
    lang: 'id',
    baseSeed: 777,
    nowMs: 1_700_000_000_000,
  });
  assert.equal(queue.length, 8);
  const hashes = new Set(queue.map((e) => e.fingerprint.hash));
  assert.equal(hashes.size, 8);
  for (const ep of queue) {
    assert.equal(ep.activeModes.length, 5);
    assert.equal(new Set(ep.activeModes).size, 5);
    assert.ok(ep.seedCode.startsWith('EDU-'));
    assert.ok(ep.title.length > 5);
  }
});

test('EpisodeHistoryLedger caps size at limit and tracks hashes cleanly', () => {
  const ledger = new EpisodeHistoryLedger(12, 'test_unused_key');
  const queue = generateBatchEpisodeQueue(15, {
    mode: 'guess_sound',
    format: 'short_9_16',
    lang: 'en',
    baseSeed: 555,
    nowMs: 1_700_000_000_000,
  });
  for (const ep of queue) {
    ledger.record(ep.fingerprint, false);
  }
  assert.equal(ledger.count(), 12);
  assert.equal(ledger.hasHash(queue[14].fingerprint.hash), true);
  assert.equal(ledger.hasHash(queue[0].fingerprint.hash), false);
  ledger.clear(false);
  assert.equal(ledger.count(), 0);
});
