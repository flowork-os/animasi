import type { SeriesJobItem } from './seriesFactory.ts';

export type BatchJobStatus = 'pending' | 'active' | 'done' | 'failed' | 'cancelled';

export interface BatchQueueEntry {
  job: SeriesJobItem;
  status: BatchJobStatus;
  sizeMb?: number;
  storageMode?: 'stream' | 'memory';
  error?: string;
}

export interface BatchQueueSummary {
  total: number;
  pending: number;
  active: number;
  done: number;
  failed: number;
  cancelled: number;
  totalSizeMb: number;
}

/**
 * Guarantees every queued batch job carries active retention/monetization flags
 * (hook 2s intro, fallback studio ad banner, and closing CTA) baked into frames.
 */
export function enforceBatchMonetization(jobs: readonly SeriesJobItem[]): SeriesJobItem[] {
  return jobs.map((job) => ({
    ...job,
    hasHook: true,
    hasAdFallback: true,
    hasEndCta: true,
    config: {
      ...job.config,
      includeHook: true,
    },
  }));
}

export function createBatchQueueEntries(jobs: readonly SeriesJobItem[]): BatchQueueEntry[] {
  return enforceBatchMonetization(jobs).map((job) => ({
    job,
    status: 'pending',
  }));
}

export function updateBatchQueueEntry(
  entries: readonly BatchQueueEntry[],
  jobId: string,
  patch: Partial<Omit<BatchQueueEntry, 'job'>>,
): BatchQueueEntry[] {
  return entries.map((entry) => (entry.job.id === jobId ? { ...entry, ...patch } : entry));
}

export function markRemainingBatchCancelled(entries: readonly BatchQueueEntry[]): BatchQueueEntry[] {
  return entries.map((entry) =>
    entry.status === 'pending' || entry.status === 'active'
      ? { ...entry, status: 'cancelled' }
      : entry,
  );
}

export function summarizeBatchQueue(entries: readonly BatchQueueEntry[]): BatchQueueSummary {
  let pending = 0;
  let active = 0;
  let done = 0;
  let failed = 0;
  let cancelled = 0;
  let totalSizeMb = 0;

  for (const e of entries) {
    if (e.status === 'pending') pending++;
    else if (e.status === 'active') active++;
    else if (e.status === 'done') {
      done++;
      totalSizeMb += e.sizeMb ?? 0;
    } else if (e.status === 'failed') failed++;
    else if (e.status === 'cancelled') cancelled++;
  }

  return {
    total: entries.length,
    pending,
    active,
    done,
    failed,
    cancelled,
    totalSizeMb: Math.round(totalSizeMb * 10) / 10,
  };
}
