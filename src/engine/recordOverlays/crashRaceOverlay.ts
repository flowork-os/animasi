import type { CrashRaceHudSnapshot } from '../../sim/crashRace/index.ts';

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

  ctx.fillStyle = '#facc15';
  ctx.font = `900 ${Math.round(14 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STUNT CRASH RACE', boardX + 12 * s, boardY + 18 * s);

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

  // Center dramatic callout / countdown
  if (hud.countdownValue > 0 || hud.calloutText) {
    const label = hud.countdownValue > 0 ? String(hud.countdownValue) : hud.calloutText;
    const isNum = hud.countdownValue > 0;
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round((isNum ? 108 : isPortrait ? 32 : 42) * s)}px system-ui, sans-serif`;
    const cy = isNum ? h * 0.42 : h * 0.16;
    ctx.lineWidth = Math.max(4, (isNum ? 10 : 7) * s);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeText(label, w * 0.5, cy);
    ctx.fillStyle = hud.calloutColor || '#facc15';
    ctx.fillText(label, w * 0.5, cy);
  }

  ctx.restore();
}
