import { buildEndCtaText, buildGuessPrompt } from '../showEngagement.ts';
import type { EscapeRunHudSnapshot, EscapeRunPlan, EscapeRunState } from './types.ts';

export function interpolateEscapeRunState(
  prev: EscapeRunState,
  curr: EscapeRunState,
  alpha: number,
): EscapeRunState {
  const t = Math.max(0, Math.min(1, alpha));
  const lerp = (a: number, b: number) => a + (b - a) * t;
  return {
    ...curr,
    racers: curr.racers.map((cr, i) => {
      const pr = prev.racers[i] ?? cr;
      return {
        ...cr,
        x: lerp(pr.x, cr.x),
        y: lerp(pr.y, cr.y),
        z: lerp(pr.z, cr.z),
        pitchRad: lerp(pr.pitchRad, cr.pitchRad),
        rollRad: lerp(pr.rollRad, cr.rollRad),
      };
    }),
    chaser: {
      ...curr.chaser,
      z: lerp(prev.chaser.z, curr.chaser.z),
      spinAngle: lerp(prev.chaser.spinAngle, curr.chaser.spinAngle),
      bounceY: lerp(prev.chaser.bounceY, curr.chaser.bounceY),
    },
  };
}

export function buildEscapeRunHudSnapshot(
  plan: EscapeRunPlan,
  state: EscapeRunState,
): EscapeRunHudSnapshot {
  const sorted = [...state.racers].sort((a, b) => {
    if (a.status === 'escaped' && b.status === 'escaped') return a.finishRank - b.finishRank;
    if (a.status === 'escaped') return -1;
    if (b.status === 'escaped') return 1;
    if (a.status === 'crushed' && b.status !== 'crushed') return 1;
    if (b.status === 'crushed' && a.status !== 'crushed') return -1;
    return b.z - a.z;
  });

  const standings = sorted.map((r, idx) => {
    const rp = plan.racers[r.slotIndex];
    return {
      slotIndex: r.slotIndex,
      label: rp?.label ?? `Racer ${r.slotIndex + 1}`,
      colorHex: rp?.colorHex ?? '#facc15',
      isHero: Boolean(rp?.isHero),
      status: r.status,
      rank: idx + 1,
      progress01: Math.max(0, Math.min(1, r.z / plan.finishZ)),
    };
  });

  const heroRow = standings.find((s) => s.isHero) ?? standings[0];
  const heroState = state.racers[0];
  const gapMeters = Math.max(0, Math.round((heroState?.z ?? 0) - (state.chaser.z + plan.chaserRadius * 0.72)));
  const danger01 = Math.max(0, Math.min(1, 1 - gapMeters / 36));
  const cd = state.phase === 'countdown' ? (Math.max(1, Math.min(3, Math.ceil(state.countdownLeft))) as 1 | 2 | 3) : 0;

  return {
    lang: plan.lang,
    phase: state.phase,
    chaserKind: plan.chaserKind,
    chaserGapMeters: gapMeters,
    chaserDanger01: danger01,
    countdownValue: cd,
    slowMoActive: state.timeScale < 0.85,
    heroRank: heroRow?.rank ?? 1,
    heroStatus: heroRow?.status ?? 'running',
    heroProgress01: heroRow?.progress01 ?? 0,
    survivors: state.racers.filter((r) => r.status === 'escaped').length,
    calloutText: state.calloutText,
    calloutColor: state.calloutColor,
    guessPrompt:
      state.phase === 'intro_guess'
        ? buildGuessPrompt(
            plan.racers.map((r) => ({ label: r.label, colorHex: r.colorHex })),
            plan.lang,
            'escape',
          )
        : null,
    endCta: state.phase === 'finale' ? buildEndCtaText(plan.lang) : null,
    standings,
  };
}
