import * as THREE from 'three';
import {
  getSoundQuizLabel,
  type SoundQuizActorMeta,
} from '../../sim/eduModes/guessSound.ts';
import type { EpisodeLang } from '../../sim/eduAutoDirector.ts';

export function createMarqueeTexture(
  mode: 'mystery' | 'reveal',
  accentHex: string,
  badgeNumber: number,
  actor?: SoundQuizActorMeta,
  lang: EpisodeLang = 'id',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = mode === 'reveal' ? '#064e3b' : '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = mode === 'reveal' ? '#34d399' : accentHex;
    ctx.fillRect(0, 0, canvas.width, 28);
    ctx.fillRect(0, canvas.height - 28, canvas.width, 28);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 36, canvas.width - 36, canvas.height - 72);

    ctx.fillStyle = mode === 'reveal' ? '#34d399' : accentHex;
    ctx.beginPath();
    ctx.arc(110, 160, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 56px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(badgeNumber), 110, 164);

    if (mode === 'mystery' || !actor) {
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 108px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('?  ?  ?', 540, 134);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(lang === 'en' ? 'MYSTERY GARAGE • GUESS!' : 'GARASI MISTERI • TEBAK!', 540, 224);
    } else {
      const label = getSoundQuizLabel(actor, lang).toUpperCase();
      ctx.font = '104px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
      ctx.fillText(actor.emoji, 248, 162);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      const fontSize = label.length > 14 ? 54 : label.length > 10 ? 64 : 74;
      ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(label, 336, 136);

      const hint = lang === 'en' ? actor.soundHintEn : actor.soundHintId;
      ctx.fillStyle = '#fde047';
      ctx.font = '800 36px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(hint || (lang === 'en' ? 'CORRECT!' : 'BENAR!'), 336, 218);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStopPadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 24;
    ctx.strokeRect(20, 20, 472, 472);

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 10;
    ctx.setLineDash([28, 22]);
    ctx.beginPath();
    ctx.moveTo(120, 32);
    ctx.lineTo(120, 480);
    ctx.moveTo(392, 32);
    ctx.lineTo(392, 480);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(52, 370, 408, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 68px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STOP', 256, 418);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGarageDoorTexture(
  accentHex: string,
  badgeNumber: number,
  lang: EpisodeLang = 'id',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 512);

    // Corrugated horizontal shutter slats
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#273449' : '#1b2638';
      ctx.fillRect(0, y, 512, 30);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, y + 29, 512, 3);
    }

    // Accent side trims
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 22, 512);
    ctx.fillRect(490, 0, 22, 512);

    // Bottom hazard stripe bar
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 458, 512, 54);
    ctx.fillStyle = '#0f172a';
    for (let sx = -64; sx < 576; sx += 56) {
      ctx.beginPath();
      ctx.moveTo(sx, 512);
      ctx.lineTo(sx + 26, 458);
      ctx.lineTo(sx + 48, 458);
      ctx.lineTo(sx + 22, 512);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing mystery badge
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(256, 200, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(256, 200, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.font = '900 132px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 256, 208);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(lang === 'en' ? `GARAGE #${badgeNumber}` : `GARASI #${badgeNumber}`, 256, 355);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(lang === 'en' ? 'LISTEN & GUESS!' : 'DENGAR & TEBAK!', 256, 405);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
