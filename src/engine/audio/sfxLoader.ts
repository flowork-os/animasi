import { normalizeSfxManifest } from '../../sim/sfxLibrary.ts';
import { getUniqueEntityAudioUrlsToPreload } from '../../entities/loader.ts';
import { getUniqueWeaponAudioUrlsToPreload } from '../../weapons/loader.ts';
import type { AudioRuntime } from './runtime.ts';

export function getAiSfxCount(rt: AudioRuntime): number {
  let total = 0;
  rt.sfxBuffers.forEach((list) => {
    total += list.length;
  });
  return total;
}

export function getSfxLibraryStats(rt: AudioRuntime): { totalFiles: number; folderCount: number } {
  return {
    totalFiles: getAiSfxCount(rt),
    folderCount: rt.sfxBuffers.size,
  };
}

/** Preloads real folder-based audio clips from /sfx/manifest.json into Web Audio buffers. */
export async function loadAiSfxPack(rt: AudioRuntime, forceRescan = false): Promise<number> {
  if (!rt.ctx) return getAiSfxCount(rt);
  if (rt.sfxLoadPromise) {
    await rt.sfxLoadPromise;
    if (!forceRescan) return getAiSfxCount(rt);
  } else if (!forceRescan && rt.sfxBuffers.size > 0) {
    return getAiSfxCount(rt);
  }

  const run = (async (): Promise<number> => {
    try {
      const res = await fetch('/sfx/manifest.json', { cache: 'no-store' });
      if (!res.ok) return getAiSfxCount(rt);
      const rawManifest = (await res.json()) as unknown;
      const manifest = normalizeSfxManifest(rawManifest);
      const ctx = rt.ctx;
      if (!ctx) return 0;
      const preloadBundles = async () => {
        const entityUrls = getUniqueEntityAudioUrlsToPreload();
        const weaponUrls = getUniqueWeaponAudioUrlsToPreload();
        await Promise.all([
          ...entityUrls.map(async (url) => {
            if (!forceRescan && rt.entityBuffers.has(url)) return;
            try {
              const eRes = await fetch(url, forceRescan ? { cache: 'no-store' } : undefined);
              if (!eRes.ok) return;
              const ab = await eRes.arrayBuffer();
              const buf = await ctx.decodeAudioData(ab);
              if (rt.ctx === ctx && ctx.state !== 'closed') {
                rt.entityBuffers.set(url, buf);
              }
            } catch {
              // Keep bundle isolated without cross-fallback
            }
          }),
          ...weaponUrls.map(async (url) => {
            if (!forceRescan && rt.weaponBuffers.has(url)) return;
            try {
              const wRes = await fetch(url, forceRescan ? { cache: 'no-store' } : undefined);
              if (!wRes.ok) return;
              const ab = await wRes.arrayBuffer();
              const buf = await ctx.decodeAudioData(ab);
              if (rt.ctx === ctx && ctx.state !== 'closed') {
                rt.weaponBuffers.set(url, buf);
              }
            } catch {
              // Keep bundle isolated without cross-fallback
            }
          }),
        ]);
      };
      const bundlePromise = preloadBundles();
      const nextBuffers = new Map<string, AudioBuffer[]>();
      const tasks: { folderKey: string; url: string; priority: number }[] = [];
      for (const [folderKey, urls] of Object.entries(manifest.folders)) {
        const priority =
          folderKey.startsWith('edu/huruf_') ||
          folderKey.startsWith('edu/warna_') ||
          folderKey.startsWith('edu/pujian_') ||
          folderKey.startsWith('edu/bentuk_') ||
          folderKey === 'aksi/sorak'
            ? 0
            : folderKey.startsWith('edu/')
              ? 1
              : 2;
        for (const url of urls) {
          tasks.push({ folderKey, url, priority });
        }
      }
      tasks.sort((a, b) => a.priority - b.priority);
      let cursor = 0;
      const workerCount = Math.min(8, tasks.length);
      const workers = Array.from({ length: workerCount }, async () => {
        while (true) {
          const idx = cursor++;
          if (idx >= tasks.length) return;
          if (rt.ctx !== ctx || ctx.state === 'closed') return;
          const { folderKey, url } = tasks[idx];
          try {
            const audioRes = await fetch(url, forceRescan ? { cache: 'no-store' } : undefined);
            if (!audioRes.ok) continue;
            const ab = await audioRes.arrayBuffer();
            const buf = await ctx.decodeAudioData(ab);
            const list = nextBuffers.get(folderKey);
            if (list) list.push(buf);
            else nextBuffers.set(folderKey, [buf]);
            if (!forceRescan && rt.ctx === ctx) {
              const liveList = rt.sfxBuffers.get(folderKey);
              if (liveList) liveList.push(buf);
              else rt.sfxBuffers.set(folderKey, [buf]);
            }
          } catch {
            // Skip unreadable clip cleanly
          }
        }
      });
      await Promise.all([bundlePromise, ...workers]);
      if (rt.ctx !== ctx || ctx.state === 'closed') return 0;
      rt.sfxBuffers = nextBuffers;
      for (const existingKey of Array.from(rt.lastSfxIdxByFolder.keys())) {
        if (!nextBuffers.has(existingKey)) {
          rt.lastSfxIdxByFolder.delete(existingKey);
        }
      }
    } catch {
      // Gracefully keep existing buffers / procedural fallback if offline
    }
    return getAiSfxCount(rt);
  })();

  rt.sfxLoadPromise = run.finally(() => {
    if (rt.sfxLoadPromise === run) {
      rt.sfxLoadPromise = null;
    }
  });
  return rt.sfxLoadPromise;
}

export async function rescanSfxFolders(
  rt: AudioRuntime,
  unlock: (skipInitialSfxLoad?: boolean) => void,
): Promise<{ totalFiles: number; folderCount: number }> {
  unlock(true);
  await loadAiSfxPack(rt, true);
  return getSfxLibraryStats(rt);
}
