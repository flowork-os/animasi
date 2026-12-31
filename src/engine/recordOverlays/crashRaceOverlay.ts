import type { CrashRaceHudSnapshot } from '../../sim/crashRace/index.ts';
import { drawEndCtaOverlay, drawGuessPromptOverlay } from './engagementOverlay.ts';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const STAGE_LABEL_ID: Record<string, string> = {
  intact: 'AMAN',
  smoking: 'BERASAP',
  burning: 'TERBAKAR',
  exploded: 'KO',
};

const STAGE_COLOR: Record<string, string> = {
  intact: '#22c55e',
  smoking: '#eab308',
  burning: '#f97316',
  exploded: '#ef4444',
};

/**
 * Draws zero-lag sports HUD for Stunt Crash Race directly onto the canvas
 * so both live preview and offline MP4 exports capture 16:9 and 9:16 cleanly.
 */
export function drawCrashRaceOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: CrashRaceHudSnapshot,
  isPortrait: boolean,
): void {
  const s = Math.min(w, h) / 720;
  ctx.save();

  // Top-left live leaderboard card
  const boardW = (isPortrait ? 250 : 285) * s;
  const rowH = 26 * s;
  const boardX = 18 * s;
  const boardY = 18 * s;
  const boardH = (36 + hud.standings.length * rowH) * s;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
  roundRect(ctx, boardX, boardY, boardW, boardH, 12 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();

  ctx.fillStyle = hud.variant === 'edu' ? '#67e8f9' : '#facc15';
  ctx.font = `900 ${Math.round(13.5 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(hud.variant === 'edu' ? 'CRASH RACE EDUKASI' : 'STUNT CRASH RACE', boardX + 12 * s, boardY + 18 * s);

  hud.standings.forEach((row, i) => {
    const ry = boardY + (36 + i * rowH) * s;
    if (row.isHero) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      roundRect(ctx, boardX + 6 * s, ry - 10 * s, boardW - 12 * s, rowH - 3 * s, 6 * s);
      ctx.fill();
    }
    ctx.fillStyle = i === 0 ? '#facc15' : '#e2e8f0';
    ctx.font = `800 ${Math.round(12 * s)}px system-ui, sans-serif`;
    ctx.fillText(`#${row.rank}`, boardX + 12 * s, ry + 1 * s);

    ctx.fillStyle = row.colorHex;
    ctx.beginPath();
    ctx.arc(boardX + 42 * s, ry + 1 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.round(11.5 * s)}px system-ui, sans-serif`;
    const shortName = row.label.length > 14 ? `${row.label.slice(0, 13)}…` : row.label;
    ctx.fillText(shortName, boardX + 54 * s, ry + 1 * s);

    ctx.fillStyle = STAGE_COLOR[row.stage] ?? '#22c55e';
    ctx.textAlign = 'right';
    ctx.font = `800 ${Math.round(10 * s)}px system-ui, sans-serif`;
    ctx.fillText(hud.lang === 'id' ? STAGE_LABEL_ID[row.stage] : row.stage.toUpperCase(), boardX + boardW - 12 * s, ry + 1 * s);
    ctx.textAlign = 'left';
  });

  // Slow-mo cinematic badge
  if (hud.slowMoActive) {
    const bx = w - 210 * s;
    const by = 22 * s;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
    roundRect(ctx, bx, by, 188 * s, 38 * s, 10 * s);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.round(15 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('⚡ SLOW-MO 0.35×', bx + 94 * s, by + 20 * s);
  }

  // Hero damage bar bottom-left
  const barW = 240 * s;
  const barX = 18 * s;
  const barY = h - 66 * s;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.8)';
  roundRect(ctx, barX, barY, barW, 46 * s, 10 * s);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'left';
  ctx.font = `800 ${Math.round(11 * s)}px system-ui, sans-serif`;
  const dmgLabel = hud.lang === 'id' ? 'KERUSAKAN JAGOAN' : 'HERO DAMAGE';
  ctx.fillText(`${dmgLabel} · #${hud.heroRank}`, barX + 12 * s, barY + 15 * s);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, barX + 12 * s, barY + 26 * s, barW - 24 * s, 11 * s, 5 * s);
  ctx.fill();
  const fillW = Math.max(0, Math.min(1, hud.heroDamagePct / 100)) * (barW - 24 * s);
  ctx.fillStyle = STAGE_COLOR[hud.heroStage] ?? '#22c55e';
  if (fillW > 2) {
    roundRect(ctx, barX + 12 * s, barY + 26 * s, fillW, 11 * s, 5 * s);
    ctx.fill();
  }

  // Active Edu Quiz score + question banner
  if (hud.edu) {
    const scoreW = 148 * s;
    const scoreX = w - scoreW - 18 * s;
    const scoreY = 18 * s;
    ctx.fillStyle = 'rgba(10, 14, 24, 0.84)';
    roundRect(ctx, scoreX, scoreY, scoreW, 38 * s, 10 * s);
    ctx.fill();
    ctx.strokeStyle = hud.edu.heroTurboActive ? '#facc15' : 'rgba(56,189,248,0.65)';
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.stroke();
    ctx.fillStyle = hud.edu.heroTurboActive ? '#fde047' : '#34d399';
    ctx.font = `900 ${Math.round(13 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const scoreLbl = hud.lang === 'id' ? `BENAR ${hud.edu.heroCorrect}/${hud.edu.totalQuestions}` : `SCORE ${hud.edu.heroCorrect}/${hud.edu.totalQuestions}`;
    ctx.fillText(hud.edu.heroTurboActive ? `⚡ TURBO! ${scoreLbl}` : scoreLbl, scoreX + scoreW * 0.5, scoreY + 20 * s, scoreW - 12 * s);

    if (hud.edu.activeQuestion && !hud.guessPrompt && !hud.endCta && hud.countdownValue <= 0) {
      const qW = Math.min(w * 0.88, (isPortrait ? 470 : 580) * s);
      const qH = (isPortrait ? 82 : 76) * s;
      const qX = (w - qW) * 0.5;
      const qY = h * (isPortrait ? 0.14 : 0.04);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.88)';
      roundRect(ctx, qX, qY, qW, qH, 14 * s);
      ctx.fill();
      ctx.strokeStyle = hud.edu.activeQuestion.targetColorHex;
      ctx.lineWidth = Math.max(2, 3 * s);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round((isPortrait ? 19 : 21) * s)}px system-ui, sans-serif`;
      const qTxt = hud.lang === 'id' ? hud.edu.activeQuestion.promptId : hud.edu.activeQuestion.promptEn;
      ctx.fillText(qTxt, w * 0.5, qY + 22 * s, qW - 24 * s);

      const chipGap = 8 * s;
      const chipW = (qW - 24 * s - chipGap * 2) / 3;
      hud.edu.gates.forEach((g, idx) => {
        const cx = qX + 12 * s + idx * (chipW + chipGap);
        const cy = qY + 40 * s;
        ctx.fillStyle = g.colorHex;
        roundRect(ctx, cx, cy, chipW, (isPortrait ? 32 : 28) * s, 8 * s);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = `900 ${Math.round(11.5 * s)}px system-ui, sans-serif`;
        ctx.fillText(`${g.badge}: ${g.label}`, cx + chipW * 0.5, cy + (isPortrait ? 16 : 14) * s, chipW - 8 * s);
      });
    }
  }

  // Center guess prompt / dramatic callout / countdown / end CTA
  if (hud.guessPrompt) {
    drawGuessPromptOverlay(ctx, w, h, hud.guessPrompt, isPortrait);
  } else if (hud.countdownValue > 0 || hud.calloutText) {
    const label = hud.countdownValue > 0 ? String(hud.countdownValue) : hud.calloutText;
    const isNum = hud.countdownValue > 0;
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round((isNum ? 98 : isPortrait ? 30 : 38) * s)}px system-ui, sans-serif`;
    const cy = isNum ? h * 0.36 : h * (hud.edu ? 0.25 : 0.16);
    ctx.lineWidth = Math.max(4, (isNum ? 10 : 7) * s);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeText(label, w * 0.5, cy);
    ctx.fillStyle = hud.calloutColor || '#facc15';
    ctx.fillText(label, w * 0.5, cy);
  }

  if (hud.endCta) {
    drawEndCtaOverlay(ctx, w, h, hud.endCta, isPortrait);
  }

  ctx.restore();
}
