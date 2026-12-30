import type { EpisodeFingerprint } from './typesAndPools.ts';

export class EpisodeHistoryLedger {
  private maxItems: number;
  private storageKey: string;
  private items: EpisodeFingerprint[] = [];

  constructor(maxItems = 100, storageKey = 'flow_edu_episode_history_v1') {
    this.maxItems = Math.max(1, maxItems);
    this.storageKey = storageKey;
    this.load();
  }

  load(): this {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return this;
      const raw = window.localStorage.getItem(this.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) this.items = parsed.slice(-this.maxItems);
      }
    } catch {
      // ignore
    }
    return this;
  }

  private save(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(this.storageKey, JSON.stringify(this.items));
    } catch {
      // ignore
    }
  }

  record(fp: EpisodeFingerprint, persist = true): void {
    this.items.push(fp);
    if (this.items.length > this.maxItems) {
      this.items = this.items.slice(this.items.length - this.maxItems);
    }
    if (persist) this.save();
  }

  hasHash(hash: string): boolean {
    return this.items.some((it) => it.hash === hash);
  }

  all(): readonly EpisodeFingerprint[] {
    return this.items;
  }

  getAll(): readonly EpisodeFingerprint[] {
    return this.items;
  }

  count(): number {
    return this.items.length;
  }

  clear(persist = true): void {
    this.items = [];
    if (persist) {
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(this.storageKey);
        }
      } catch {
        // ignore
      }
    }
  }
}
