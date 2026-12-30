export type ThumbnailThemeId = 'neon' | 'fire' | 'sunny' | 'versus' | 'rainbow';

export interface YouTubeMetadata {
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
  thumbnailHeadline: string;
  thumbnailBadge: string;
  lang: string;
}

export const THUMBNAIL_THEMES: Array<{
  id: ThumbnailThemeId;
  label: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
}> = [
  { id: 'rainbow', label: 'Rainbow Fun', bgTop: '#ec4899', bgBottom: '#3b82f6', accent: '#facc15' },
  { id: 'neon', label: 'Neon Glow', bgTop: '#0ea5e9', bgBottom: '#4c1d95', accent: '#facc15' },
  { id: 'fire', label: 'Epic Fire', bgTop: '#dc2626', bgBottom: '#450a0a', accent: '#fde047' },
  { id: 'sunny', label: 'Sunny Kids', bgTop: '#38bdf8', bgBottom: '#16a34a', accent: '#facc15' },
  { id: 'versus', label: 'VS Battle', bgTop: '#2563eb', bgBottom: '#dc2626', accent: '#ffffff' },
];

export function generateYouTubeMetadata(opts: {
  topic?: string;
  clipName?: string;
  wordsRaw?: string;
  mapName?: string;
  presetName?: string;
  channelName?: string;
  aspect?: '16:9' | '9:16';
  hasBirthday?: boolean;
  birthdayName?: string;
  hasPlayground?: boolean;
  durationSec?: number;
  battleActive?: boolean;
  battleMode?: string;
  heroName?: string;
  lang?: string;
}): YouTubeMetadata {
  const lang = opts.lang ?? 'en';
  const isId = lang === 'id';
  const rawTopic = opts.topic ?? opts.clipName ?? opts.wordsRaw?.split(',')[0] ?? (opts.hasBirthday && opts.birthdayName ? `Birthday ${opts.birthdayName}` : '');
  const topic = rawTopic.trim() || (isId ? 'Petualangan Kendaraan 3D' : '3D Vehicle Adventure');
  const map = (opts.mapName ?? opts.presetName ?? opts.channelName)?.trim() || 'FLOW-ANIMATION';
  return {
    title: isId ? `${topic} di ${map}! | Animasi 3D Anak` : `${topic} in ${map}! | 3D Kids Animation`,
    description: isId
      ? `Tonton serunya ${topic} di peta ${map} dalam animasi 3D penuh warna!\nJangan lupa LIKE, SUBSCRIBE, dan aktifkan lonceng notifikasi!`
      : `Watch ${topic} on ${map} in colorful 3D animation!\nDon't forget to LIKE, SUBSCRIBE, and ring the bell!`,
    tags: ['3d animation', 'kids', 'vehicles', topic.toLowerCase(), map.toLowerCase(), 'flow-animation'],
    hashtags: ['#3DAnimation', '#KidsVideos', '#FlowAnimation', opts.aspect === '9:16' ? '#Shorts' : '#Animation'],
    thumbnailHeadline: topic.toUpperCase().slice(0, 26),
    thumbnailBadge: opts.aspect === '9:16' ? 'SHORTS' : 'NEW 3D',
    lang,
  };
}

export function generateVsMetadata(
  heroA: string,
  heroB: string,
  lang = 'en',
  aspect: '16:9' | '9:16' = '16:9',
  channelName?: string,
): YouTubeMetadata {
  return generateYouTubeMetadata({
    topic: lang === 'id' ? `${heroA} VS ${heroB} Pertarungan Epik` : `${heroA} VS ${heroB} Epic Battle`,
    lang,
    aspect,
    channelName,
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

export interface DrawThumbnailOpts {
  sourceCanvas?: HTMLCanvasElement | null;
  title?: string;
  headline?: string;
  subtitle?: string;
  badge?: string;
  channelName?: string;
  showChannel?: boolean;
  aspect?: '16:9' | '9:16';
  themeId?: ThumbnailThemeId;
  layoutMode?: 'single' | 'vs';
  leftLabel?: string;
  rightLabel?: string;
  rightImage?: CanvasImageSource | null;
  rightW?: number;
  rightH?: number;
}

export function drawYouTubeThumbnail(
  canvasOrCtx: HTMLCanvasElement | CanvasRenderingContext2D,
  optsOrW: DrawThumbnailOpts | number,
  hArg?: number,
  leftImg?: CanvasImageSource | null,
  _leftW?: number,
  _leftH?: number,
  optsArg?: DrawThumbnailOpts,
): void {
  const isCtx = typeof optsOrW === 'number';
  const ctx = isCtx ? (canvasOrCtx as CanvasRenderingContext2D) : (canvasOrCtx as HTMLCanvasElement).getContext('2d');
  if (!ctx) return;
  const w = isCtx ? optsOrW : (canvasOrCtx as HTMLCanvasElement).width;
  const h = isCtx ? (hArg ?? 720) : (canvasOrCtx as HTMLCanvasElement).height;
  const opts: DrawThumbnailOpts = isCtx ? (optsArg ?? {}) : optsOrW;

  const theme = THUMBNAIL_THEMES.find((t) => t.id === opts.themeId) ?? THUMBNAIL_THEMES[0];
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const src = isCtx ? leftImg : opts.sourceCanvas;
  if (opts.layoutMode === 'vs' && src && opts.rightImage) {
    ctx.drawImage(src, 0, 0, w * 0.5, h);
    ctx.drawImage(opts.rightImage, w * 0.5, 0, w * 0.5, h);
  } else if (src) {
    ctx.drawImage(src, 0, 0, w, h);
  }
  const overlay = ctx.createLinearGradient(0, h * 0.45, 0, h);
  overlay.addColorStop(0, 'rgba(0,0,0,0)');
  overlay.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = overlay;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.lineWidth = Math.max(6, Math.round(h * 0.02));
  ctx.strokeStyle = '#09090b';
  ctx.fillStyle = theme.accent;
  const mainSize = Math.round(h * 0.12);
  ctx.font = `900 ${mainSize}px system-ui, sans-serif`;
  const title = (opts.headline || opts.title || 'FLOW-ANIMATION').toUpperCase();
  ctx.strokeText(title, w * 0.5, h * 0.82);
  ctx.fillText(title, w * 0.5, h * 0.82);

  const sub = opts.subtitle || opts.badge || (opts.showChannel ? opts.channelName : '');
  if (sub) {
    const subSize = Math.round(h * 0.06);
    ctx.font = `800 ${subSize}px system-ui, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeText(sub, w * 0.5, h * 0.92);
    ctx.fillText(sub, w * 0.5, h * 0.92);
  }
}
