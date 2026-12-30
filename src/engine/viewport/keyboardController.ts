import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportHandle, SimulatorViewportProps } from './types.ts';

export interface KeyboardControllerDeps {
  getProps: () => SimulatorViewportProps;
  getApi: () => SimulatorViewportHandle | null;
  getActiveControlId: () => string | null;
  rigMap: Map<string, SceneRigEntry>;
}

export interface KeyboardControllerHandle {
  keys: Set<string>;
  consumePendingSpaceJump: () => boolean;
  clearInputs: () => void;
  dispose: () => void;
}

export function createKeyboardController(deps: KeyboardControllerDeps): KeyboardControllerHandle {
  const { getProps, getApi, getActiveControlId, rigMap } = deps;
  const keys = new Set<string>();
  let pendingSpaceJump = false;

  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    keys.add(e.code);
    const props = getProps();
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'PageUp', 'PageDown'].includes(
        e.code,
      )
    ) {
      if (props.mode === 'play') e.preventDefault();
    }
    if (props.mode === 'play') {
      const api = getApi();
      if (e.code === 'Space' && !e.repeat) pendingSpaceJump = true;
      if (e.code === 'KeyF') api?.enterOrExitVehicle();
      if (e.code === 'KeyC') {
        const activeId = getActiveControlId();
        const active = activeId ? rigMap.get(activeId)?.meta : undefined;
        if (active && active.interaction !== 'aircraft') {
          api?.toggleTrailerHitch();
        }
      }
      if (e.code === 'KeyK') props.onLightCycle?.();
      if (e.code === 'KeyR') api?.repairActiveVehicle();
      if (e.code === 'KeyE') api?.fireActiveWeapon();
      if (e.code === 'KeyV') props.onHoverToggle?.();
      if (e.code === 'KeyB') props.audioEngine.setHorn(true);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
    if (e.code === 'KeyB') getProps().audioEngine.setHorn(false);
  };

  const clearInputs = () => {
    keys.clear();
    pendingSpaceJump = false;
    getProps().audioEngine.setHorn(false);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', clearInputs);

  return {
    keys,
    consumePendingSpaceJump: () => {
      const val = pendingSpaceJump;
      pendingSpaceJump = false;
      return val;
    },
    clearInputs,
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    },
  };
}
