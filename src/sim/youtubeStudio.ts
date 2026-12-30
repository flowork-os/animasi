export type ThumbnailThemeId = 'neon' | 'fire' | 'sunny' | 'versus';

export interface YouTubeMetadata {
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
}

export const THUMBNAIL_THEMES: Array<{
  id: ThumbnailThemeId;
  label: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
}> = [
  { id: 'neon', label: 'Neon Glow', bgTop: '#0ea5e9', bgBottom: '#4c1d95', accent: '#facc15' },
  { id: 'fire', label: 'Epic Fire', bgTop: '#dc2626', bgBottom: '#450a0a', accent: '#fde047' },
  { id: 'sunny', label: 'Sunny Kids', bgTop: '#38bdf8', bgBottom: '#16a34a', accent: '#facc15' },
  { id: 'versus', label: 'VS Battle', bgTop: '#2563eb', bgBottom: '#dc2626', accent: '#ffffff' },
];

export function generateYouTubeMetadata(opts: {
  topic: string;
  mapName?: string;
  lang?: 'id' | 'en';
}): YouTubeMetadata {
  const isId = opts.lang === 'id';
  const topic = opts.topic.trim() || (isId ? 'Petualangan Kendaraan 3D' : '3D Vehicle Adventure');
  const map = opts.mapName?.trim() || 'FLOW-ANIMATION';
  return {
    title: isId ? `${topic} di ${map}! | Animasi 3D Anak` : `${topic} in ${map}! | 3D Kids Animation`,
    description: isId
      ? `Tonton serunya ${topic} di peta ${map} dalam animasi 3D penuh warna!\nJangan lupa LIKE, SUBSCRIBE, dan aktifkan lonceng notifikasi!`
      : `Watch ${topic} on ${map} in colorful 3D animation!\nDon't forget to LIKE, SUBSCRIBE, and ring the bell!`,
    tags: ['3d animation', 'kids', 'vehicles', topic.toLowerCase(), map.toLowerCase(), 'flow-animation'],
    hashtags: ['#3DAnimation', '#KidsVideos', '#FlowAnimation', '#Shorts'],
  };
}

export function generateVsMetadata(heroA: string, heroB: string, lang: 'id' | 'en' = 'en'): YouTubeMetadata {
  return generateYouTubeMetadata({
    topic: lang === 'id' ? `${heroA} VS ${heroB} Pertarungan Epik` : `${heroA} VS ${heroB} Epic Battle`,
    lang,
  });
}

export function formatMetadataTextFile(meta: YouTubeMetadata): string {
  return [
    `TITLE:\n${meta.title}`,
    `\nDESCRIPTION:\n${meta.description}`,
    `\nTAGS:\n${meta.tags.join(', ')}`,
    `\nHASHTAGS:\n${meta.hashtags.join(' ')}`,
  ].join('\n');
}

export function drawYouTubeThumbnail(
  canvas: HTMLCanvasElement,
  opts: {
    sourceCanvas?: HTMLCanvasElement | null;
    title: string;
    subtitle?: string;
    themeId?: ThumbnailThemeId;
  },
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const theme = THUMBNAIL_THEMES.find((t) => t.id === opts.themeId) ?? THUMBNAIL_THEMES[0];
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (opts.sourceCanvas) {
    ctx.drawImage(opts.sourceCanvas, 0, 0, w, h);
    const overlay = ctx.createLinearGradient(0, h * 0.45, 0, h);
    overlay.addColorStop(0, 'rgba(0,0,0,0)');
    overlay.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.textAlign = 'center';
  ctx.lineWidth = Math.max(6, Math.round(h * 0.02));
  ctx.strokeStyle = '#09090b';
  ctx.fillStyle = theme.accent;
  const mainSize = Math.round(h * 0.13);
  ctx.font = `900 ${mainSize}px system-ui, sans-serif`;
  const title = (opts.title || 'FLOW-ANIMATION').toUpperCase();
  ctx.strokeText(title, w * 0.5, h * 0.82);
  ctx.fillText(title, w * 0.5, h * 0.82);

  if (opts.subtitle) {
    const subSize = Math.round(h * 0.065);
    ctx.font = `800 ${subSize}px system-ui, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeText(opts.subtitle, w * 0.5, h * 0.92);
    ctx.fillText(opts.subtitle, w * 0.5, h * 0.92);
  }
}
