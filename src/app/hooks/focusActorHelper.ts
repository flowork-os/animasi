import type { RefObject } from 'react';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';

export interface ScheduleFocusOptions {
  switchActive?: boolean;
  initialDelayMs?: number;
  intervalMs?: number;
  maxAttempts?: number;
}

const pendingCancelMap = new WeakMap<RefObject<SimulatorViewportHandle | null>, () => void>();

export function scheduleFocusObject(
  viewportRef: RefObject<SimulatorViewportHandle | null>,
  actorId: string | null | undefined,
  opts: ScheduleFocusOptions = {},
): () => void {
  pendingCancelMap.get(viewportRef)?.();
  if (!actorId) return () => {};

  const { switchActive = false, initialDelayMs = 40, intervalMs = 80, maxAttempts = 12 } = opts;
  let cancelled = false;
  let timerId: number | null = null;
  let rafId: number | null = null;
  let attempts = 0;

  const cancel = () => {
    cancelled = true;
    if (timerId !== null) window.clearTimeout(timerId);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    timerId = null;
    rafId = null;
    if (pendingCancelMap.get(viewportRef) === cancel) {
      pendingCancelMap.delete(viewportRef);
    }
  };

  const tryFocus = () => {
    if (cancelled) return;
    const api = viewportRef.current;
    attempts += 1;
    if (api) {
      if (switchActive) api.switchActiveVehicle(actorId);
      const focused = api.focusObject(actorId);
      if (focused === true) {
        cancel();
        return;
      }
    }
    if (attempts >= maxAttempts) {
      cancel();
      return;
    }
    timerId = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(tryFocus);
    }, intervalMs);
  };

  pendingCancelMap.set(viewportRef, cancel);
  timerId = window.setTimeout(() => {
    rafId = window.requestAnimationFrame(tryFocus);
  }, initialDelayMs);

  return cancel;
}
