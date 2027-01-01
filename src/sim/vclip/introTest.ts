import type { VClipAction, VClipCameraStyle, VClipProjectConfig, VClipSegment } from './types.ts';
import type { VClipSetpieceId } from './worldCatalog.ts';

export type VClipIntroTestFilter = 'all' | 'once' | 'loop' | 'solo' | 'duo';

export interface VClipIntroTestOverride {
  enabled: boolean;
  action: VClipAction;
  camera?: VClipCameraStyle;
  setpieceId?: VClipSetpieceId;
  filterMode?: VClipIntroTestFilter;
}

/**
 * Actions whose choreography plays ONCE from localSec=0 without looping back.
 */
export const VCLIP_ONE_SHOT_ACTIONS: ReadonlySet<string> = new Set([
  'pick_flower', 'smash_guitar', 'drop_umbrella', 'pack_suitcase', 'release_lantern',
  'throw_stone', 'paper_plane', 'tear_letter', 'take_photo', 'sweep_desk',
  'pound_table', 'close_door', 'place_ring', 'rip_diary', 'open_curtain',
  'duo_give_flower', 'duo_make_up', 'duo_birthday', 'duo_return_box', 'duo_awkward_meet',
  'duo_chase_stay', 'duo_jealous', 'duo_wave_goodbye', 'duo_walk_away',
  'open_gate', 'wipe_fog_window', 'tie_shoelaces', 'turn_on_desk_lamp', 'roll_car_window',
]);

export function isOneShotVClipAction(actionId: string): boolean {
  return VCLIP_ONE_SHOT_ACTIONS.has(actionId);
}

export function isIntroSegment(segment: Pick<VClipSegment, 'sectionKind' | 'index'>): boolean {
  return segment.sectionKind === 'intro' || segment.index === 1;
}

export function isIntroTestActiveAt(
  config: Pick<VClipProjectConfig, 'director'>,
  segment: Pick<VClipSegment, 'sectionKind' | 'index'>,
): boolean {
  const ov = config.director?.introTest;
  return Boolean(ov?.enabled && ov.action && isIntroSegment(segment));
}

export function applyIntroTestOverride(
  segment: VClipSegment,
  config: Pick<VClipProjectConfig, 'director'>,
): VClipSegment {
  const ov = config.director?.introTest;
  if (!ov?.enabled || !isIntroSegment(segment)) return segment;
  const hasSp = Boolean(ov.setpieceId && ov.setpieceId !== 'none');
  return {
    ...segment,
    action: ov.action,
    camera: ov.camera ?? segment.camera,
    setpieceId: hasSp ? ov.setpieceId : segment.setpieceId,
    worldMapId: hasSp ? undefined : segment.worldMapId,
  };
}

export interface IntroTestActionItem {
  id: VClipAction;
  label: string;
  duoOnly?: boolean;
}

export function filterActionsForIntroTest(
  actions: readonly IntroTestActionItem[],
  filterMode: VClipIntroTestFilter,
): IntroTestActionItem[] {
  if (filterMode === 'once') return actions.filter((a) => isOneShotVClipAction(a.id));
  if (filterMode === 'loop') return actions.filter((a) => !isOneShotVClipAction(a.id));
  if (filterMode === 'solo') return actions.filter((a) => !a.duoOnly);
  if (filterMode === 'duo') return actions.filter((a) => Boolean(a.duoOnly));
  return [...actions];
}
