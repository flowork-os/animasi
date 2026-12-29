import type { GlobalLangCode } from './studioPro.ts';
import { filterKidsSafeWords } from './edu.ts';

export type ThumbnailThemeId = 'rainbow' | 'gold' | 'neon' | 'berry';

export interface YouTubeMetadata {
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
  thumbnailHeadline: string;
  thumbnailBadge: string;
  lang: GlobalLangCode;
}

export interface YouTubeMetaInput {
  clipName?: string;
  wordsRaw?: string;
  lang: GlobalLangCode;
  aspect: '16:9' | '9:16';
  presetName?: string;
  durationSec?: number;
  hasBirthday?: boolean;
  birthdayName?: string;
  hasPlayground?: boolean;
  channelName?: string;
  battleActive?: boolean;
  battleMode?: string;
  heroName?: string;
}

export interface ThumbnailTheme {
  id: ThumbnailThemeId;
  label: string;
  frameA: string;
  frameB: string;
  badgeBg: string;
  badgeText: string;
  titleFill: string;
  titleStroke: string;
  glow: string;
}

export const THUMBNAIL_THEMES: ThumbnailTheme[] = [
  {
    id: 'rainbow',
    label: 'Pelangi',
    frameA: '#f43f5e',
    frameB: '#38bdf8',
    badgeBg: '#facc15',
    badgeText: '#0f172a',
    titleFill: '#ffffff',
    titleStroke: '#0f172a',
    glow: 'rgba(250, 204, 21, 0.75)',
  },
  {
    id: 'gold',
    label: 'Emas',
    frameA: '#fbbf24',
    frameB: '#f97316',
    badgeBg: '#ef4444',
    badgeText: '#ffffff',
    titleFill: '#fef08a',
    titleStroke: '#451a03',
    glow: 'rgba(245, 158, 11, 0.8)',
  },
  {
    id: 'neon',
    label: 'Neon',
    frameA: '#22d3ee',
    frameB: '#a855f7',
    badgeBg: '#ec4899',
    badgeText: '#ffffff',
    titleFill: '#ffffff',
    titleStroke: '#1e1b4b',
    glow: 'rgba(34, 211, 238, 0.78)',
  },
  {
    id: 'berry',
    label: 'Berry',
    frameA: '#ec4899',
    frameB: '#8b5cf6',
    badgeBg: '#22c55e',
    badgeText: '#052e16',
    titleFill: '#ffffff',
    titleStroke: '#500724',
    glow: 'rgba(236, 72, 153, 0.75)',
  },
];

export function getThumbnailTheme(id: ThumbnailThemeId): ThumbnailTheme {
  return THUMBNAIL_THEMES.find((t) => t.id === id) ?? THUMBNAIL_THEMES[0];
}

function makeBaseKeywords(lang: GlobalLangCode): {
  kidsTags: string[];
  hashtags: string[];
  subscribeLine: string;
} {
  if (lang === 'id') {
    return {
      kidsTags: [
        'animasi anak',
        'belajar membaca',
        'belajar huruf abc',
        'mobil truk anak',
        'edukasi anak indonesia',
        'video anak pintar',
        'truk warna warni',
        'playground 3d',
      ],
      hashtags: ['#BelajarSambilBermain', '#VideoAnak', '#MobilTruk', '#ABCAnak', '#ShortsAnak'],
      subscribeLine: 'Jangan lupa Subscribe, Like, dan tulis nama si kecil di komentar untuk episode berikutnya!',
    };
  }
  if (lang === 'es') {
    return {
      kidsTags: [
        'videos para niños',
        'aprender letras abc',
        'camiones de colores',
        'educacion infantil',
        'colores para niños',
      ],
      hashtags: ['#VideosParaNinos', '#AprenderABC', '#Camiones', '#EducacionInfantil', '#Shorts'],
      subscribeLine: '¡Suscríbete, dale Like y comenta el nombre para el próximo episodio!',
    };
  }
  if (lang === 'de') {
    return {
      kidsTags: [
        'kindervideos',
        'abc lernen',
        'bunte lkws',
        'farben lernen',
        'lernvideo kinder',
      ],
      hashtags: ['#KinderVideo', '#ABCLernen', '#LKW', '#FarbenLernen', '#Shorts'],
      subscribeLine: 'Abonnieren, Liken und Namen in die Kommentare schreiben!',
    };
  }
  if (lang === 'fr') {
    return {
      kidsTags: [
        'videos pour enfants',
        'apprendre alphabet',
        'camions colores',
        'couleurs pour enfants',
      ],
      hashtags: ['#Enfants', '#Alphabet', '#Camions', '#ApprendreEnSamusant', '#Shorts'],
      subscribeLine: 'Abonne-toi, Like et commente un prénom pour le prochain épisode !',
    };
  }
  if (lang === 'pt') {
    return {
      kidsTags: [
        'videos infantis',
        'aprender alfabeto',
        'caminhoes coloridos',
        'cores para criancas',
      ],
      hashtags: ['#VideosInfantis', '#Alfabeto', '#Caminhoes', '#Criancas', '#Shorts'],
      subscribeLine: 'Inscreva-se, curta e comente o nome para o próximo vídeo!',
    };
  }
  return {
    kidsTags: [
      'kids learning video',
      'learn abc',
      'colorful trucks for kids',
      'spelling for toddlers',
      '3d kids animation',
      'cars and trucks',
      'learn colors and numbers',
      'kids playground 3d',
    ],
    hashtags: ['#KidsLearning', '#LearnABC', '#TrucksForKids', '#Toddlers', '#Shorts'],
    subscribeLine: 'Subscribe, Like, and comment your name below for the next episode!',
  };
}

/**
 * Generates kid-safe, high-CTR YouTube Title, Description, Tags, Hashtags,
 * and Thumbnail Headline across 6 global languages.
 */
export function generateYouTubeMetadata(input: YouTubeMetaInput): YouTubeMetadata {
  const safeWords = filterKidsSafeWords(input.wordsRaw || '').words;
  const wordPreview = safeWords.slice(0, 3).join(' · ');
  const isShorts = input.aspect === '9:16';
  const preset = input.presetName?.trim() || 'FLOW-ANIMATION 3D';
  const channel = input.channelName?.trim() || 'FLOW KIDS TV';
  const kw = makeBaseKeywords(input.lang);

  let thumbnailBadge = 'ABC · 123';
  let thumbnailHeadline = safeWords[0] ? `SPELL ${safeWords[0]}!` : 'TRUCKS & ABC!';
  let title = '';
  let bodyIntro = '';

  if (input.battleActive) {
    const hero = (input.heroName || 'HERO').trim().toUpperCase().slice(0, 18);
    const modeTag = (input.battleMode || 'BATTLE').toUpperCase();
    thumbnailBadge = modeTag === 'CHASE' ? 'POLICE CHASE' : 'EPIC BATTLE';
    thumbnailHeadline =
      input.lang === 'id'
        ? modeTag === 'CHASE'
          ? `${hero} KABUR!`
          : `${hero} SERANG!`
        : modeTag === 'CHASE'
          ? `${hero} CHASE!`
          : `${hero} BATTLE!`;
    title =
      input.lang === 'id'
        ? modeTag === 'CHASE'
          ? `🚨 Kejar-Kejaran Polisi! ${hero} Kabur Habis-Habisan 3D${isShorts ? ' #Shorts' : ''}`
          : `🔥 Pertempuran Epik ${hero} di ${preset}! Siapa Menang?${isShorts ? ' #Shorts' : ''}`
        : modeTag === 'CHASE'
          ? `🚨 Police Chase! ${hero} High-Speed 3D Escape${isShorts ? ' #Shorts' : ''}`
          : `🔥 Epic ${hero} 3D Battle in ${preset}! Who Wins?${isShorts ? ' #Shorts' : ''}`;
    bodyIntro =
      input.lang === 'id'
        ? `Aksi penuh ledakan bersama ${hero} di arena ${preset}! Tulis jagoan favoritmu di komentar untuk episode battle berikutnya!`
        : `Explosive 3D battle action starring ${hero} in ${preset}! Comment your favorite fighter for the next showdown!`;
  } else if (input.hasBirthday && input.birthdayName) {
    const safeName = filterKidsSafeWords(input.birthdayName).words[0] ?? 'FRIEND';
    thumbnailBadge = 'BIRTHDAY';
    thumbnailHeadline =
      input.lang === 'id' ? `SELAMAT ULTAH ${safeName}!` : `HAPPY BIRTHDAY ${safeName}!`;
    title =
      input.lang === 'id'
        ? `🎂 Selamat Ulang Tahun ${safeName}! Pesta Truk Warna & Kembang Api 3D${isShorts ? ' #Shorts' : ''}`
        : `🎂 Happy Birthday ${safeName}! 3D Rainbow Trucks & Fireworks Party${isShorts ? ' #Shorts' : ''}`;
    bodyIntro =
      input.lang === 'id'
        ? `Yuk rayakan ulang tahun spesial ${safeName} bersama truk warna-warni, kue ulang tahun 3D, pelangi, dan hujan konfeti ceria!`
        : `Celebrate ${safeName}'s special birthday with colorful 3D trucks, rainbow tunnel, birthday cake, and fireworks!`;
  } else if (input.hasPlayground) {
    thumbnailBadge = 'PLAYGROUND';
    thumbnailHeadline =
      input.lang === 'id' ? 'SERUNYA PLAYGROUND 3D!' : '3D PHYSICS PLAYGROUND!';
    title =
      input.lang === 'id'
        ? `🎢 Truk Lompat Trampolin, Jembatan Goyang & Domino Balok Huruf!${isShorts ? ' #Shorts' : ''}`
        : `🎢 Trucks Jump Trampoline, Wobble Bridge & ABC Domino Chain!${isShorts ? ' #Shorts' : ''}`;
    bodyIntro =
      input.lang === 'id'
        ? `Lihat serunya truk warna-warni melewati jembatan goyang, pintu ayun, cuci mobil berbusa, trampolin raksasa, dan merobohkan domino huruf!`
        : `Watch colorful trucks bounce on a giant trampoline, cross a wobble bridge, splash through a foamy car wash, and knock down ABC dominoes!`;
  } else if (input.lang === 'id') {
    thumbnailBadge = safeWords.length > 0 ? 'EJA NAMA' : 'BELAJAR 3D';
    thumbnailHeadline = safeWords[0] ? `EJA ${safeWords[0]}!` : 'TRUK WARNA & ABC!';
    title = wordPreview
      ? `🚚 Belajar Eja ${wordPreview}! Truk Warna-Warni & Pelangi 3D${isShorts ? ' #Shorts' : ''}`
      : `🚚 Truk Warna-Warni Belajar ABC, Angka & Bentuk di ${preset}${isShorts ? ' #Shorts' : ''}`;
    bodyIntro = `Yuk belajar membaca, mengeja huruf ${wordPreview || 'A-Z'}, mengenal warna, dan angka sambil bermain bersama kendaraan 3D di ${preset}!`;
  } else {
    thumbnailBadge = safeWords.length > 0 ? 'SPELLING' : 'ABC · 123';
    thumbnailHeadline = safeWords[0] ? `SPELL ${safeWords[0]}!` : 'TRUCKS & ABC!';
    title = wordPreview
      ? `🚚 Spell ${wordPreview}! Colorful Trucks Learn ABC & Colors${isShorts ? ' #Shorts' : ''}`
      : `🚚 Colorful Trucks Learn ABC, Numbers & Shapes in ${preset}${isShorts ? ' #Shorts' : ''}`;
    bodyIntro = `Join our friendly 3D trucks to spell ${wordPreview || 'A to Z'}, discover bright colors, count numbers, and enjoy fun learning adventures!`;
  }

  // Keep title comfortably inside YouTube's 100-char limit
  if (title.length > 100) {
    title = `${title.slice(0, 97).trim()}...`;
  }

  const tags = Array.from(
    new Set([
      ...kw.kidsTags,
      ...safeWords.slice(0, 5).map((w) => w.toLowerCase()),
      isShorts ? 'youtube shorts' : 'kids video',
      channel.toLowerCase(),
    ]),
  ).slice(0, 15);

  const hashtags = isShorts
    ? Array.from(new Set(['#Shorts', ...kw.hashtags])).slice(0, 5)
    : kw.hashtags.filter((h) => !h.toLowerCase().includes('short')).slice(0, 5);

  const durLine = input.durationSec ? `\n⏱ Duration: ${Math.max(1, Math.round(input.durationSec))}s` : '';
  const description = [
    bodyIntro,
    '',
    kw.subscribeLine,
    '',
    `Channel: ${channel}${durLine}`,
    hashtags.join(' '),
  ].join('\n');

  return {
    title,
    description,
    tags,
    hashtags,
    thumbnailHeadline,
    thumbnailBadge,
    lang: input.lang,
  };
}

export function formatMetadataTextFile(meta: YouTubeMetadata): string {
  return [
    '=== JUDUL / TITLE ===',
    meta.title,
    '',
    '=== DESKRIPSI / DESCRIPTION ===',
    meta.description,
    '',
    '=== TAGS (Copy ke YouTube Studio) ===',
    meta.tags.join(', '),
    '',
    '=== HASHTAGS ===',
    meta.hashtags.join(' '),
    '',
    '=== TEKS THUMBNAIL ===',
    `${meta.thumbnailBadge} | ${meta.thumbnailHeadline}`,
  ].join('\n');
}

export interface ThumbnailRenderOptions {
  aspect: '16:9' | '9:16';
  headline: string;
  badge: string;
  channelName?: string;
  showChannel?: boolean;
  themeId: ThumbnailThemeId;
  layoutMode?: 'single' | 'vs';
  leftLabel?: string;
  rightLabel?: string;
  rightImage?: CanvasImageSource | null;
  rightW?: number;
  rightH?: number;
}

export function generateVsMetadata(
  leftName: string,
  rightName: string,
  lang: GlobalLangCode,
  aspect: '16:9' | '9:16',
  channelName = 'FLOW KIDS TV',
): YouTubeMetadata {
  const left = (leftName || 'HERO').trim().toUpperCase().slice(0, 16);
  const right = (rightName || 'MONSTER').trim().toUpperCase().slice(0, 16);
  const isShorts = aspect === '9:16';
  const kw = makeBaseKeywords(lang);
  const headline = `${left} VS ${right}!`;
  const title =
    lang === 'id'
      ? `⚡ ${left} VS ${right}! Pertarungan Epik 3D Siapa Menang?${isShorts ? ' #Shorts' : ''}`
      : `⚡ ${left} VS ${right}! Epic 3D Battle — Who Wins?${isShorts ? ' #Shorts' : ''}`;
  const description =
    lang === 'id'
      ? `Pertarungan seru ${left} melawan ${right} dengan efek ledakan, laser, dan aksi cepat 3D! Tulis jagoan kamu di komentar!\n\nChannel: ${channelName}\n${kw.hashtags.join(' ')}`
      : `Watch the epic showdown between ${left} and ${right} with explosive 3D action! Comment who wins!\n\nChannel: ${channelName}\n${kw.hashtags.join(' ')}`;
  return {
    title: title.slice(0, 100),
    description,
    tags: Array.from(new Set([left.toLowerCase(), right.toLowerCase(), `${left.toLowerCase()} vs ${right.toLowerCase()}`, ...kw.kidsTags])).slice(0, 15),
    hashtags: isShorts ? Array.from(new Set(['#Shorts', '#Battle3D', ...kw.hashtags])).slice(0, 5) : kw.hashtags.slice(0, 5),
    thumbnailHeadline: headline,
    thumbnailBadge: 'EPIC BATTLE',
    lang,
  };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource | null | undefined,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  fallbackA: string,
  fallbackB: string,
): void {
  if (img && srcW > 0 && srcH > 0) {
    const srcRatio = srcW / srcH;
    const dstRatio = dw / dh;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcRatio > dstRatio) {
      sw = srcH * dstRatio;
      sx = (srcW - sw) * 0.5;
    } else {
      sh = srcW / dstRatio;
      sy = (srcH - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  } else {
    const bg = ctx.createLinearGradient(dx, dy, dx + dw, dy + dh);
    bg.addColorStop(0, fallbackA);
    bg.addColorStop(1, fallbackB);
    ctx.fillStyle = bg;
    ctx.fillRect(dx, dy, dw, dh);
  }
}

function drawLightningSeam(
  ctx: CanvasRenderingContext2D,
  xTop: number,
  xBot: number,
  h: number,
  scale: number,
): void {
  const segs = 12;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const baseX = xTop + (xBot - xTop) * t;
    const jitter = i === 0 || i === segs ? 0 : Math.sin(i * 2.7) * 26 * scale;
    pts.push({ x: baseX + jitter, y: h * t });
  }
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Outer electric gold/cyan glow
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
  ctx.lineWidth = 22 * scale;
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 32 * scale;
  ctx.stroke();
  // Inner blinding white core
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8 * scale;
  ctx.stroke();
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = Math.max(2, outerR * 0.09);
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

function wrapHeadline(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  maxLines = 2,
): string[] {
  const words = text.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxW) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        current = words.slice(i).join(' ');
        break;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Renders a vibrant, high-contrast YouTube thumbnail directly onto a 2D canvas.
 * Supports classic single-frame mode AND 1-click VS Split Battle mode across 16:9 and 9:16.
 */
export function drawYouTubeThumbnail(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sourceImage: CanvasImageSource | null,
  sourceW: number,
  sourceH: number,
  opts: ThumbnailRenderOptions,
): void {
  const theme = getThumbnailTheme(opts.themeId);
  const isPortrait = opts.aspect === '9:16' || h > w;
  const s = isPortrait ? w / 1080 : w / 1280;
  const isVs = opts.layoutMode === 'vs';

  ctx.clearRect(0, 0, w, h);

  if (isVs) {
    const slant = Math.round((isPortrait ? 55 : 95) * s);
    const xTop = w * 0.5 + slant;
    const xBot = w * 0.5 - slant;

    // Left fighter panel (Electric Blue side)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(xTop, 0);
    ctx.lineTo(xBot, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.clip();
    drawCoverImage(ctx, sourceImage, sourceW, sourceH, 0, 0, w * 0.62, h, '#0284c7', '#1e3a8a');
    const blueTint = ctx.createLinearGradient(0, 0, w * 0.55, h);
    blueTint.addColorStop(0, 'rgba(14, 165, 233, 0.28)');
    blueTint.addColorStop(1, 'rgba(15, 23, 42, 0.48)');
    ctx.fillStyle = blueTint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Right fighter panel (Fiery Red side)
    const rightImg = opts.rightImage ?? sourceImage;
    const rightW = opts.rightImage ? (opts.rightW ?? sourceW) : sourceW;
    const rightH = opts.rightImage ? (opts.rightH ?? sourceH) : sourceH;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xTop, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(xBot, h);
    ctx.closePath();
    ctx.clip();
    drawCoverImage(ctx, rightImg, rightW, rightH, w * 0.38, 0, w * 0.62, h, '#dc2626', '#7f1d1d');
    const redTint = ctx.createLinearGradient(w * 0.45, 0, w, h);
    redTint.addColorStop(0, 'rgba(239, 68, 68, 0.26)');
    redTint.addColorStop(1, 'rgba(69, 10, 10, 0.52)');
    ctx.fillStyle = redTint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Lightning seam across the split
    drawLightningSeam(ctx, xTop, xBot, h, s);

    // Center glowing VS emblem
    const vsCx = w * 0.5;
    const vsCy = h * 0.47;
    const vsR = Math.round((isPortrait ? 112 : 98) * s);
    ctx.save();
    ctx.shadowColor = 'rgba(250, 204, 21, 0.9)';
    ctx.shadowBlur = 34 * s;
    const vsGrad = ctx.createRadialGradient(vsCx, vsCy, vsR * 0.15, vsCx, vsCy, vsR);
    vsGrad.addColorStop(0, '#fde047');
    vsGrad.addColorStop(0.65, '#f97316');
    vsGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = vsGrad;
    ctx.beginPath();
    ctx.arc(vsCx, vsCy, vsR, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.round(10 * s);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    const vsFont = Math.round((isPortrait ? 102 : 92) * s);
    ctx.font = `900 italic ${vsFont}px "Plus Jakarta Sans", "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.round(16 * s);
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('VS', vsCx, vsCy + 4 * s);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('VS', vsCx, vsCy + 4 * s);
    ctx.restore();

    // Fighter name banners (top-left blue / top-right red)
    const drawSideTag = (label: string, alignRight: boolean, bg: string) => {
      const txt = (label || (alignRight ? 'MONSTER' : 'HERO')).trim().toUpperCase().slice(0, 14);
      const tFont = Math.round((isPortrait ? 38 : 34) * s);
      ctx.save();
      ctx.font = `900 ${tFont}px "Plus Jakarta Sans", "Arial Black", sans-serif`;
      const padX = Math.round(28 * s);
      const tW = Math.min(w * 0.42, ctx.measureText(txt).width + padX * 2);
      const tH = tFont + Math.round(22 * s);
      const tX = alignRight ? w - tW - Math.round(46 * s) : Math.round(46 * s);
      const tY = Math.round((isPortrait ? 190 : 122) * s);
      ctx.fillStyle = bg;
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 16 * s;
      ctx.beginPath();
      ctx.roundRect(tX, tY, tW, tH, Math.round(14 * s));
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = Math.round(5 * s);
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, tX + tW / 2, tY + tH / 2 + 1, tW - padX);
      ctx.restore();
    };
    drawSideTag(opts.leftLabel || 'HERO', false, '#0284c7');
    drawSideTag(opts.rightLabel || 'MONSTER', true, '#dc2626');
  } else {
    // 1. Background image (cover-crop so zero distortion) or playful gradient fallback
    drawCoverImage(ctx, sourceImage, sourceW, sourceH, 0, 0, w, h, '#0ea5e9', '#ec4899');
  }

  // 2. Subtle top & bottom gradient scrims so headline & badge pop crisply
  const bottomScrim = ctx.createLinearGradient(0, h * 0.48, 0, h);
  bottomScrim.addColorStop(0, 'rgba(2, 6, 23, 0)');
  bottomScrim.addColorStop(1, 'rgba(2, 6, 23, 0.85)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, h * 0.48, w, h * 0.52);

  const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.25);
  topScrim.addColorStop(0, 'rgba(2, 6, 23, 0.48)');
  topScrim.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, w, h * 0.25);

  // 3. Vibrant rounded border frame (red-vs-blue automatically in VS mode)
  const borderW = Math.round(22 * s);
  const frameGrad = ctx.createLinearGradient(0, 0, w, h);
  if (isVs) {
    frameGrad.addColorStop(0, '#38bdf8');
    frameGrad.addColorStop(0.5, '#facc15');
    frameGrad.addColorStop(1, '#ef4444');
  } else {
    frameGrad.addColorStop(0, theme.frameA);
    frameGrad.addColorStop(1, theme.frameB);
  }
  ctx.save();
  ctx.lineWidth = borderW;
  ctx.strokeStyle = frameGrad;
  ctx.strokeRect(borderW / 2, borderW / 2, w - borderW, h - borderW);
  ctx.restore();

  // 4. Playful corner stars (single kids mode only; keep VS Split razor-clean)
  if (!isVs) {
    drawStar(ctx, w - Math.round(96 * s), Math.round(96 * s), Math.round(44 * s), Math.round(20 * s), '#facc15');
    drawStar(ctx, Math.round(88 * s), h - Math.round(isPortrait ? 380 * s : 230 * s), Math.round(28 * s), Math.round(13 * s), '#f472b6');
  }

  // 5. Top-left Badge Pill
  const badgeText = (opts.badge || (isVs ? 'EPIC BATTLE' : 'ABC · 123')).trim().toUpperCase();
  const badgeFont = Math.round((isPortrait ? 44 : 38) * s);
  ctx.save();
  ctx.font = `900 ${badgeFont}px "Plus Jakarta Sans", "Arial Black", sans-serif`;
  const bPadX = Math.round(30 * s);
  const bPadY = Math.round(14 * s);
  const bW = Math.min(w * 0.72, ctx.measureText(badgeText).width + bPadX * 2);
  const bH = badgeFont + bPadY * 2;
  const bX = Math.round(52 * s);
  const bY = Math.round((isPortrait ? 90 : 48) * s);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = Math.round(18 * s);
  ctx.fillStyle = isVs ? '#facc15' : theme.badgeBg;
  ctx.beginPath();
  ctx.roundRect(bX, bY, bW, bH, Math.round(24 * s));
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.round(6 * s);
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = isVs ? '#0f172a' : theme.badgeText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, bX + bW / 2, bY + bH / 2 + 2, bW - bPadX);
  ctx.restore();

  // 6. Optional Channel Brand Stamp
  if (opts.showChannel && opts.channelName?.trim() && !isVs) {
    const chText = opts.channelName.trim().toUpperCase();
    const chFont = Math.round((isPortrait ? 30 : 24) * s);
    ctx.save();
    ctx.font = `800 ${chFont}px "Plus Jakarta Sans", sans-serif`;
    const chPadX = Math.round(20 * s);
    const chW = Math.min(w * 0.45, ctx.measureText(chText).width + chPadX * 2);
    const chH = chFont + Math.round(18 * s);
    const chX = bX;
    const chY = bY + bH + Math.round(14 * s);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.roundRect(chX, chY, chW, chH, Math.round(14 * s));
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(chText, chX + chW / 2, chY + chH / 2 + 1, chW - chPadX);
    ctx.restore();
  }

  // 7. Giant Outlined Headline (bottom center)
  const headline = (opts.headline || (isVs ? 'HERO VS MONSTER!' : 'TRUCKS & ABC!')).trim().toUpperCase();
  const maxTextW = w - Math.round(120 * s);
  let fontSize = Math.round((isPortrait ? 116 : 108) * s);
  ctx.save();
  ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", "Arial Black", sans-serif`;
  let lines = wrapHeadline(ctx, headline, maxTextW, 2);
  while (
    fontSize > Math.round(42 * s) &&
    lines.some((line) => ctx.measureText(line).width > maxTextW)
  ) {
    fontSize -= Math.round(6 * s);
    ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", "Arial Black", sans-serif`;
    lines = wrapHeadline(ctx, headline, maxTextW, 2);
  }
  const lineH = fontSize * 1.08;
  const totalTextH = lines.length * lineH;
  const bottomMargin = isPortrait ? Math.round(180 * s) : Math.round(64 * s);
  let curY = h - bottomMargin - totalTextH + fontSize * 0.55;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const line of lines) {
    ctx.shadowColor = isVs ? 'rgba(250, 204, 21, 0.85)' : theme.glow;
    ctx.shadowBlur = Math.round(28 * s);
    ctx.lineWidth = Math.round(fontSize * 0.2);
    ctx.strokeStyle = isVs ? '#0f172a' : theme.titleStroke;
    ctx.strokeText(line, w / 2, curY, maxTextW);
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.round(fontSize * 0.06);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.strokeText(line, w / 2, curY, maxTextW);
    ctx.fillStyle = isVs ? '#fef08a' : theme.titleFill;
    ctx.fillText(line, w / 2, curY, maxTextW);
    curY += lineH;
  }
  ctx.restore();
}
