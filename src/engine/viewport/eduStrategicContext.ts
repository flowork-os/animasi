import { getMapAdSlotsFile } from '../../maps/loader.ts';
import {
  DEFAULT_BRANDING_EXCLUSION_RADIUS_M,
  type EduBrandingZone,
  type EduStrategicContext,
  type WashStationTarget,
} from '../../sim/adBillboards.ts';
import type { SpellingLayout } from '../../sim/spelling.ts';
import { computeNeonPlanksLayout } from '../neonPlanks.ts';
import { buildOrderedEduTargets } from './eduStrategicTargets.ts';
import type { SimulatorViewportProps } from './types.ts';

function isEduObjectAsset(assetId: string): boolean {
  return (
    assetId === 'color_tunnel' ||
    assetId === 'letter_block' ||
    assetId === 'shape_block' ||
    assetId === 'number_block' ||
    assetId === 'color_garage'
  );
}

export function buildEduStrategicContext(
  cur: SimulatorViewportProps,
  activeSpellingLayout: SpellingLayout | null,
): { ctx: EduStrategicContext; sig: string } {
  const focalTargets: Array<{ x: number; z: number }> = [];
  const washStations: WashStationTarget[] = [];
  let colorTunnelCount = 0;
  let eduBlockCount = 0;
  let letterCount = 0;
  let shapeCount = 0;
  let routeWaypoints: Array<{ x: number; z: number }> = [];

  const planksLayout = computeNeonPlanksLayout(cur.terrain.size);
  const brandingRadius = Math.min(
    DEFAULT_BRANDING_EXCLUSION_RADIUS_M,
    Math.max(24, cur.terrain.size * 0.2),
  );
  const brandingZones: EduBrandingZone[] = [
    { x: planksLayout.leftPlank.x, z: planksLayout.leftPlank.z, radius: brandingRadius },
    { x: planksLayout.rightPlank.x, z: planksLayout.rightPlank.z, radius: brandingRadius },
  ];

  for (const o of cur.objects) {
    if (o.assetId === 'color_tunnel' || o.assetId === 'foam_car_wash') {
      washStations.push({
        id: o.id,
        assetId: o.assetId,
        x: o.position.x,
        y: o.position.y,
        z: o.position.z,
        rotationY: o.rotationY ?? 0,
        scale: o.scale ?? 1,
      });
    }
    if (o.assetId === 'color_tunnel') {
      colorTunnelCount += 1;
      focalTargets.push({ x: o.position.x, z: o.position.z });
    } else if (isEduObjectAsset(o.assetId)) {
      eduBlockCount += 1;
      focalTargets.push({ x: o.position.x, z: o.position.z });
    }
    if (o.assetId === 'letter_block') letterCount += 1;
    else if (o.assetId === 'shape_block') shapeCount += 1;
    if (o.waypoints && o.waypoints.length >= 2 && (o.isMainVehicle || routeWaypoints.length === 0)) {
      routeWaypoints = o.waypoints.map((w) => ({ x: w.x, z: w.z }));
    }
  }

  const isGuessSoundMode = Boolean(cur.guessSoundPlan && cur.guessSoundPlan.rounds.length > 0);
  const isShadowQuizMode = Boolean(cur.shadowQuizPlan && cur.shadowQuizPlan.rounds.length > 0);
  const isSpellMode =
    cur.activeStudioSubMode === 'spell' ||
    Boolean(cur.spellingHud) ||
    Boolean(cur.spelling?.active) ||
    Boolean(activeSpellingLayout);
  const isQuizMode = cur.activeStudioSubMode === 'quiz' || Boolean(cur.quizBanner);
  const isColorMode =
    cur.activeStudioSubMode === 'colors' || Boolean(cur.colorTunnelSettings?.active);
  const isCountingMode = Boolean(cur.countingDropActive);
  const sub = cur.activeStudioSubMode;

  let modeTag = 'none';
  if (isGuessSoundMode || isShadowQuizMode || isSpellMode) modeTag = 'spell';
  else if (isQuizMode) modeTag = 'quiz';
  else if (isColorMode) modeTag = 'colors';
  else if (sub === 'shapes') modeTag = 'shapes';
  else if (sub === 'az') modeTag = 'az';
  else if (isCountingMode) modeTag = 'count';
  else if (
    sub === 'track' ||
    sub === 'battle' ||
    sub === 'manual' ||
    sub === 'play' ||
    cur.adSurfaceMode === 'battle' ||
    cur.adSurfaceMode === 'track' ||
    cur.adSurfaceMode === 'free' ||
    cur.adSurfaceMode === 'manual'
  ) {
    modeTag = 'none';
  } else if (colorTunnelCount > 0) modeTag = 'colors';
  else if (shapeCount >= 2 && shapeCount >= letterCount) modeTag = 'shapes';
  else if (letterCount >= 2) modeTag = 'az';
  else if (eduBlockCount >= 2) modeTag = 'edu_blocks';

  const hasEduTargets = isGuessSoundMode || isShadowQuizMode
    ? true
    : modeTag === 'colors'
      ? washStations.length > 0 || isColorMode
      : modeTag === 'quiz'
        ? cur.objects.some(
            (o) =>
              o.visible !== false &&
              (o.assetId === 'letter_block' ||
                o.assetId === 'number_block' ||
                o.assetId === 'shape_block' ||
                o.interaction === 'animal'),
          )
        : eduBlockCount >= 2 || isSpellMode || isCountingMode;

  if (modeTag === 'spell' && isGuessSoundMode && cur.guessSoundPlan) {
    routeWaypoints = cur.guessSoundPlan.rounds.flatMap((r) => [
      r.driveFromPos,
      r.curveCtrlPos,
      r.approachPos,
      r.stopPos,
      r.exitPos,
    ]);
    focalTargets.length = 0;
    focalTargets.push(...cur.guessSoundPlan.rounds.map((r) => r.stopPos));
  } else if (modeTag === 'spell' && isShadowQuizMode && cur.shadowQuizPlan) {
    routeWaypoints = cur.shadowQuizPlan.rounds.flatMap((r) => [
      r.driveFromPos,
      r.curveCtrlPos,
      r.approachPos,
      r.stopPos,
      r.exitPos,
    ]);
    focalTargets.length = 0;
    focalTargets.push(...cur.shadowQuizPlan.rounds.map((r) => r.stopPos));
    for (const r of cur.shadowQuizPlan.rounds) {
      const fx = -Math.sin(r.headingRotY);
      const fz = -Math.cos(r.headingRotY);
      brandingZones.push({ x: r.stopPos.x, z: r.stopPos.z, radius: 10.5 });
      brandingZones.push({ x: r.stopPos.x - fx * 10, z: r.stopPos.z - fz * 10, radius: 9.0 });
    }
  }

  if (cur.tourMomentsPlan && cur.tourMomentsPlan.moments.length > 0) {
    for (const m of cur.tourMomentsPlan.moments) {
      if (m.kind === 'word_complete') continue;
      brandingZones.push({ x: m.x, z: m.z, radius: m.adExclusionRadiusM ?? 10.0 });
    }
  }

  const orderedTargets = buildOrderedEduTargets(
    cur,
    modeTag,
    isGuessSoundMode,
    activeSpellingLayout,
  );
  const active = modeTag !== 'none' && hasEduTargets;
  const firstWp = routeWaypoints[0];
  const midWp = routeWaypoints[Math.floor(routeWaypoints.length * 0.5)];
  const washSig = washStations
    .map(
      (w) =>
        `${w.id}:${Math.round(w.x)},${Math.round(w.z)},${(w.rotationY ?? 0).toFixed(2)},${(w.scale ?? 1).toFixed(2)}`,
    )
    .join(';');
  const spellSig =
    modeTag === 'spell' && activeSpellingLayout
      ? `${activeSpellingLayout.word}:${activeSpellingLayout.routeSeed}:${activeSpellingLayout.letters.length}`
      : '';
  const gsSig =
    isGuessSoundMode && cur.guessSoundPlan
      ? `${cur.guessSoundPlan.seedCode}:${cur.guessSoundPlan.lanePreset}:${cur.guessSoundRunSeq ?? 0}`
      : isShadowQuizMode && cur.shadowQuizPlan
        ? `sq:${cur.shadowQuizPlan.seedCode}:${cur.shadowQuizRunSeq ?? 0}`
        : '';
  const ordSig = orderedTargets
    .map((t) => `${t.id ?? ''}:${Math.round(t.x)},${Math.round(t.z)}`)
    .join(';');
  const surfaceMode: 'battle' | 'track' | 'free' | 'manual' | undefined =
    cur.adSurfaceMode ??
    (sub === 'battle' ? 'battle' : sub === 'track' ? 'track' : sub === 'manual' ? 'free' : undefined);
  const mapAdSlots = getMapAdSlotsFile(cur.terrain.presetId)?.slots ?? [];
  const tmSig = cur.tourMomentsPlan ? `${cur.tourMomentsPlan.seq}:${cur.tourMomentsPlan.moments.length}` : '';
  const sig = `${active ? modeTag : 'none'}|sm:${surfaceMode ?? 'none'}|ms:${mapAdSlots.length}|sp:${spellSig}|gs:${gsSig}|tm:${tmSig}|w:${washSig}|o:${ordSig}|r:${routeWaypoints.length}:${firstWp ? Math.round(firstWp.x) : 0},${firstWp ? Math.round(firstWp.z) : 0}:${midWp ? Math.round(midWp.x) : 0},${midWp ? Math.round(midWp.z) : 0}|f:${focalTargets.length}`;

  return {
    ctx: {
      active,
      modeTag,
      routeWaypoints: active ? routeWaypoints : [],
      focalTargets: active ? focalTargets : [],
      orderedTargets: active ? orderedTargets : [],
      brandingZones,
      washStations,
      surfaceMode,
      mapAdSlots,
    },
    sig,
  };
}
