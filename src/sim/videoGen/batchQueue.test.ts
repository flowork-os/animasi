import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildContentSeriesPresets,
  createBatchQueueEntries,
  markRemainingBatchCancelled,
  summarizeBatchQueue,
  updateBatchQueueEntry,
} from './index.ts';

test('createBatchQueueEntries enforces hook, ad fallback, and CTA flags on every batch job', () => {
  const jobs = buildContentSeriesPresets({
    baseConfig: {
      mode: 'crash_race',
      mapId: 'mega_ramp',
      lang: 'id',
      aspect: '16:9',
      resolution: '1080p',
      fps: 30,
      durationSec: 60,
      includeAudio: true,
      includeMusic: true,
      includeHook: false,
    },
    count: 3,
    availableMapIds: ['mega_ramp', 'sirkuit', 'kota_cyberpunk'],
    availableActors: [
      { assetId: 'supercar_svj', name: 'SVJ' },
      { assetId: 'monster_truck', name: 'Monster' },
    ],
    seed: 123,
    ensureHook: false,
  });

  const entries = createBatchQueueEntries(jobs);
  assert.equal(entries.length, 3);
  for (const e of entries) {
    assert.equal(e.status, 'pending');
    assert.equal(e.job.hasHook, true);
    assert.equal(e.job.hasAdFallback, true);
    assert.equal(e.job.hasEndCta, true);
    assert.equal(e.job.config.includeHook, true);
  }
});

test('batch queue transitions track done, failed, cancelled, and total output size accurately', () => {
  const jobs = buildContentSeriesPresets({
    baseConfig: {
      mode: 'escape_run',
      mapId: 'padang',
      lang: 'id',
      aspect: '9:16',
      resolution: '2k',
      fps: 30,
      durationSec: 45,
      includeAudio: true,
      includeMusic: true,
    },
    count: 4,
    availableMapIds: ['padang', 'pesisir', 'sirkuit', 'salju'],
    availableActors: [{ assetId: 'pickup_raptor', name: 'Raptor' }],
    seed: 99,
  });

  let queue = createBatchQueueEntries(jobs);
  queue = updateBatchQueueEntry(queue, jobs[0].id, { status: 'done', sizeMb: 68.4, storageMode: 'stream' });
  queue = updateBatchQueueEntry(queue, jobs[1].id, { status: 'failed', error: 'Codec error' });
  queue = updateBatchQueueEntry(queue, jobs[2].id, { status: 'active' });
  queue = markRemainingBatchCancelled(queue);

  const summary = summarizeBatchQueue(queue);
  assert.deepEqual(summary, {
    total: 4,
    pending: 0,
    active: 0,
    done: 1,
    failed: 1,
    cancelled: 2,
    totalSizeMb: 68.4,
  });
});
