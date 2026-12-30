import type { ModeLifecycleContext, ModePlugin } from './types.ts';

export interface ActiveModeState {
  id: string;
  sessionSeq: number;
  payload: unknown;
}

export interface ModeManager {
  getActive(): ActiveModeState | null;
  getPlugin(id: string): ModePlugin | null;
  switchTo(nextId: string, payload?: unknown): ActiveModeState;
  tick(dt: number): void;
  exitCurrent(): void;
}

export interface ModeManagerHooks {
  flushTransientAudio?: () => void;
  clearTransientCaches?: () => void;
  log?: (event: string, modeId: string) => void;
}

/**
 * Exclusive Single-Active-Mode Lock (`doc/ARCHITECT.md` Section 4B).
 *
 * Structurally prevents two modes from running simultaneously by enforcing the strict cycle:
 *   previous.onExit(ctx) -> flushTransientAudio() -> clearTransientCaches() -> next.onEnter(ctx)
 */
export function createModeManager(
  plugins: ReadonlyArray<ModePlugin>,
  hooks: ModeManagerHooks = {},
): ModeManager {
  const byId = new Map<string, ModePlugin>();
  for (const p of plugins) {
    byId.set(p.id, p);
  }

  let active: ActiveModeState | null = null;
  let seq = 0;

  const makeCtx = (state: ActiveModeState): ModeLifecycleContext => ({
    sessionSeq: state.sessionSeq,
    payload: state.payload,
    flushTransientAudio: () => hooks.flushTransientAudio?.(),
    clearTransientCaches: () => hooks.clearTransientCaches?.(),
    log: hooks.log,
  });

  const exitCurrent = () => {
    if (!active) return;
    const prevPlugin = byId.get(active.id);
    const prevCtx = makeCtx(active);
    prevPlugin?.onExit?.(prevCtx);
    hooks.log?.('exit', active.id);
    hooks.flushTransientAudio?.();
    hooks.clearTransientCaches?.();
    active = null;
  };

  const switchTo = (nextId: string, payload?: unknown): ActiveModeState => {
    const nextPlugin = byId.get(nextId);
    if (!nextPlugin) {
      throw new Error(`Unknown mode id: "${nextId}"`);
    }
    if (active && active.id === nextId && payload === undefined) {
      return active;
    }
    exitCurrent();
    seq += 1;
    active = { id: nextId, sessionSeq: seq, payload };
    nextPlugin.onEnter?.(makeCtx(active));
    hooks.log?.('enter', nextId);
    return active;
  };

  const tick = (dt: number) => {
    if (!active) return;
    const plugin = byId.get(active.id);
    plugin?.onTick?.(makeCtx(active), dt);
  };

  return {
    getActive: () => active,
    getPlugin: (id: string) => byId.get(id) ?? null,
    switchTo,
    tick,
    exitCurrent,
  };
}
