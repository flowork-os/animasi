import { stepBatch1Moment } from './batch1Runtime.ts';
import { stepBatch2Moment } from './batch2Runtime.ts';
import { stepBatch2bMoment } from './batch2bRuntime.ts';
import { stepBatch3aMoment } from './batch3aRuntime.ts';
import { willTourLoopWrap } from './variety.ts';
import {
  BRIDGE_PLANK_COUNT,
  BRIDGE_PLANK_INTERVAL_SEC,
  BRIDGE_READY_HOLD_SEC,
  CAR_WASH_MIN_HOLD_SEC,
  PATTERN_HOLD_DONE_SEC,
  WORD_COMPLETE_HOLD_SEC,
  type TourMomentEntryState,
  type TourMomentEvent,
  type TourMomentHudSnapshot,
  type TourMomentRuntimeState,
  type TourMomentsPlan,
} from './defs.ts';

function freshEntry(): TourMomentEntryState {
  return {
    phase: 'idle',
    phaseElapsed: 0,
    planksPlaced: 0,
    lastPlankDropAt: -10,
    countdownValue: 0,
    completed: false,
    promptSpoken: false,
    doneSpoken: false,
  };
}

export function createTourMomentsRuntimeState(plan: TourMomentsPlan): TourMomentRuntimeState {
  const entries: Record<string, TourMomentEntryState> = {};
  for (const m of plan.moments) entries[m.id] = freshEntry();
  return { entries, spokenLetterIndices: [], activeMomentId: null, lastLoopDist: -1, loopCount: 0 };
}

export interface TourMomentsStepResult {
  state: TourMomentRuntimeState;
  events: TourMomentEvent[];
  speedMult: number;
  washWiggle: number;
  jumpY: number;
  hud: TourMomentHudSnapshot | null;
}

export function stepTourMoments(
  plan: TourMomentsPlan,
  state: TourMomentRuntimeState,
  actorPos: { x: number; z: number },
  tourDist: number,
  dt: number,
): TourMomentsStepResult {
  const nextEntries: Record<string, TourMomentEntryState> = {};
  for (const m of plan.moments) nextEntries[m.id] = state.entries[m.id] ? { ...state.entries[m.id] } : freshEntry();
  let spokenLetterIndices = state.spokenLetterIndices ? [...state.spokenLetterIndices] : [];
  let loopCount = state.loopCount;

  const hasLoopDist = plan.totalTourDist > 20;
  const loopDist = hasLoopDist ? ((tourDist % plan.totalTourDist) + plan.totalTourDist) % plan.totalTourDist : tourDist;
  const wrap = willTourLoopWrap(plan.totalTourDist, state.loopCount, state.lastLoopDist, tourDist);

  if (wrap.wrapped) {
    loopCount = wrap.nextLoopCount;
    for (const m of plan.moments) nextEntries[m.id] = freshEntry();
    spokenLetterIndices = [];
  }

  const events: TourMomentEvent[] = [];
  if (plan.letterCheckpoints && plan.letterCheckpoints.length > 0) {
    const prevD = state.lastLoopDist;
    for (let i = 0; i < plan.letterCheckpoints.length; i++) {
      if (spokenLetterIndices.includes(i)) continue;
      const cp = plan.letterCheckpoints[i];
      const crossed = (prevD < 0 && loopDist <= 4 && cp.distAlongTour <= 4) ||
        (prevD >= 0 && prevD <= cp.distAlongTour + 0.5 && loopDist + 1.5 >= cp.distAlongTour) ||
        Math.abs(loopDist - cp.distAlongTour) <= 3.5;
      if (crossed) {
        spokenLetterIndices.push(i);
        events.push({ type: 'letter_checkpoint', checkpoint: cp, index: i });
        break;
      }
    }
  }

  let speedMult = 1;
  let washWiggle = 0;
  let jumpY = 0;
  let activeMomentId: string | null = null;
  let hud: TourMomentHudSnapshot | null = null;
  const isId = plan.lang === 'id';

  for (const m of plan.moments) {
    const e = nextEntries[m.id];
    if (e.phase === 'idle' && activeMomentId && activeMomentId !== m.id) continue;
    const dist = Math.hypot(actorPos.x - m.x, actorPos.z - m.z);
    const rawSegDelta = hasLoopDist ? Math.abs(loopDist - m.distAlongTour) : 0;
    const segDelta = hasLoopDist ? Math.min(rawSegDelta, plan.totalTourDist - rawSegDelta) : 0;
    const inRouteWindow = !hasLoopDist || segDelta <= Math.max(m.approachRadiusM + 12, 24);

    if (m.kind === 'word_complete') {
      if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
        e.phase = 'word_celebrate'; e.phaseElapsed = 0; e.promptSpoken = true;
        events.push({ type: 'word_complete', moment: m, word: m.wordLabel ?? m.doneId });
      }
      if (e.phase === 'word_celebrate') {
        e.phaseElapsed += dt; speedMult = 0; activeMomentId = m.id;
        hud = {
          momentId: m.id, kind: m.kind, phase: e.phase, lang: plan.lang,
          title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.promptId : m.promptEn,
          progress: Math.min(1, e.phaseElapsed / WORD_COMPLETE_HOLD_SEC),
          wordLabel: m.wordLabel ?? m.doneId, wordIndex: m.wordIndex, wordTotal: m.wordTotal,
        };
        if (e.phaseElapsed >= WORD_COMPLETE_HOLD_SEC) { e.phase = 'idle'; e.completed = true; e.doneSpoken = true; speedMult = 1; }
      }
    } else if (m.kind === 'car_wash') {
      if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.triggerRadiusM + 1.2) {
        e.phase = 'washing'; e.phaseElapsed = 0; e.promptSpoken = true;
        events.push({ type: 'wash_enter', moment: m });
      }
      if (e.phase === 'washing') {
        e.phaseElapsed += dt;
        speedMult = Math.min(speedMult, 0.34);
        washWiggle = Math.sin(Math.min(1, e.phaseElapsed / CAR_WASH_MIN_HOLD_SEC) * Math.PI);
        activeMomentId = m.id;
        hud = {
          momentId: m.id, kind: m.kind, phase: e.phase, lang: plan.lang,
          title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.promptId : m.promptEn,
          progress: Math.min(1, e.phaseElapsed / CAR_WASH_MIN_HOLD_SEC),
        };
        if ((e.phaseElapsed >= CAR_WASH_MIN_HOLD_SEC && dist > m.triggerRadiusM * 0.65) || e.phaseElapsed >= CAR_WASH_MIN_HOLD_SEC + 1.8) {
          e.phase = 'idle'; e.completed = true; e.doneSpoken = true;
          events.push({ type: 'wash_exit', moment: m });
        }
      }
    } else if (m.kind === 'bridge_count') {
      const total = m.plankCount ?? BRIDGE_PLANK_COUNT;
      if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
        e.phase = 'bridge_building'; e.phaseElapsed = 0; e.planksPlaced = 0; e.lastPlankDropAt = -1; e.promptSpoken = true;
        events.push({ type: 'bridge_start', moment: m });
      }
      if (e.phase === 'bridge_building') {
        e.phaseElapsed += dt; speedMult = 0; activeMomentId = m.id;
        const nextDueAt = 0.5 + e.planksPlaced * BRIDGE_PLANK_INTERVAL_SEC;
        if (e.planksPlaced < total && e.phaseElapsed >= nextDueAt) {
          e.planksPlaced += 1; e.lastPlankDropAt = e.phaseElapsed;
          events.push({ type: 'bridge_plank_drop', moment: m, count: e.planksPlaced, total });
        }
        hud = {
          momentId: m.id, kind: m.kind, phase: e.phase, lang: plan.lang,
          title: isId ? m.titleId : m.titleEn,
          subtitle: isId ? `Papan ${e.planksPlaced} / ${total}` : `Plank ${e.planksPlaced} / ${total}`,
          progress: e.planksPlaced / total, planksPlaced: e.planksPlaced, plankTotal: total,
        };
        if (e.planksPlaced >= total && e.phaseElapsed - e.lastPlankDropAt >= BRIDGE_READY_HOLD_SEC) {
          e.phase = 'bridge_ready'; e.phaseElapsed = 0; e.doneSpoken = true; speedMult = 0.85;
          hud = { ...hud, phase: e.phase, subtitle: isId ? m.doneId : m.doneEn, progress: 1 };
          events.push({ type: 'bridge_ready', moment: m });
        }
      } else if (e.phase === 'bridge_ready') {
        e.phaseElapsed += dt; speedMult = Math.min(speedMult, 0.85); activeMomentId = m.id;
        hud = {
          momentId: m.id, kind: m.kind, phase: e.phase, lang: plan.lang,
          title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
          progress: 1, planksPlaced: total, plankTotal: total,
        };
        if (e.phaseElapsed >= 2.2 || (e.phaseElapsed > 0.8 && dist > m.approachRadiusM + 4)) { e.phase = 'idle'; e.completed = true; }
      }
    } else if (m.kind === 'pattern_train') {
      if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
        e.phase = 'pattern_prompt'; e.phaseElapsed = 0; e.promptSpoken = true;
        events.push({ type: 'pattern_prompt', moment: m });
      }
      if (e.phase === 'pattern_prompt') {
        e.phaseElapsed += dt; speedMult = Math.min(speedMult, 0.58); activeMomentId = m.id;
        hud = {
          momentId: m.id, kind: m.kind, phase: e.phase, lang: plan.lang,
          title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.promptId : m.promptEn,
          progress: Math.max(0, Math.min(1, 1 - dist / Math.max(1, m.approachRadiusM))),
          patternSequence: m.patternSequence, patternAnswer: m.patternAnswer, patternRevealed: false,
        };
        if (dist <= m.triggerRadiusM * 0.85) {
          e.phase = 'pattern_done'; e.phaseElapsed = 0; e.doneSpoken = true; speedMult = 1;
          hud = { ...hud, phase: e.phase, subtitle: isId ? m.doneId : m.doneEn, progress: 1, patternRevealed: true };
          events.push({ type: 'pattern_correct', moment: m });
        }
      } else if (e.phase === 'pattern_done') {
        e.phaseElapsed += dt; activeMomentId = m.id;
        hud = {
          momentId: m.id, kind: m.kind, phase: e.phase, lang: plan.lang,
          title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn, progress: 1,
          patternSequence: m.patternSequence, patternAnswer: m.patternAnswer, patternRevealed: true,
        };
        if (e.phaseElapsed >= PATTERN_HOLD_DONE_SEC) { e.phase = 'idle'; e.completed = true; }
      }
    } else {
      const b1 = stepBatch1Moment(m, e, plan.lang, dist, inRouteWindow, dt, events);
      if (b1.handled) {
        if (b1.active) {
          activeMomentId = m.id;
          hud = b1.hud;
          speedMult = b1.speedMult === 0 ? 0 : (b1.speedMult > 1 ? b1.speedMult : Math.min(speedMult, b1.speedMult));
        }
      } else {
        const b2 = stepBatch2Moment(m, e, plan.lang, dist, inRouteWindow, dt, events);
        if (b2.handled) {
          if (b2.active) {
            activeMomentId = m.id;
            hud = b2.hud;
            speedMult = b2.speedMult === 0 ? 0 : (b2.speedMult > 1 ? b2.speedMult : Math.min(speedMult, b2.speedMult));
            washWiggle = Math.max(washWiggle, b2.mudWiggle);
            jumpY = Math.max(jumpY, b2.jumpY);
          }
        } else {
          const b2b = stepBatch2bMoment(m, e, plan.lang, dist, inRouteWindow, dt, events);
          if (b2b.handled) {
            if (b2b.active) {
              activeMomentId = m.id;
              hud = b2b.hud;
              speedMult = b2b.speedMult === 0 ? 0 : (b2b.speedMult > 1 ? b2b.speedMult : Math.min(speedMult, b2b.speedMult));
              washWiggle = Math.max(washWiggle, b2b.wiggle);
            }
          } else {
            const b3a = stepBatch3aMoment(m, e, plan.lang, dist, inRouteWindow, dt, events);
            if (b3a.active) {
              activeMomentId = m.id;
              hud = b3a.hud;
              speedMult = b3a.speedMult === 0 ? 0 : (b3a.speedMult > 1 ? b3a.speedMult : Math.min(speedMult, b3a.speedMult));
            }
          }
        }
      }
    }
  }

  return {
    state: { entries: nextEntries, spokenLetterIndices, activeMomentId, lastLoopDist: loopDist, loopCount },
    events, speedMult, washWiggle, jumpY, hud,
  };
}
