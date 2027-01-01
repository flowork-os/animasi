import * as THREE from 'three';
import { computeAspectLockedCoverUv, WALLPAPER_SKY_RATIO, wrapWallpaperVideoTime } from '../../sim/vclip/wallpaperFraming.ts';
import { blendHexWithRgb, type ResolvedWallpaperState } from '../../sim/vclip/wallpapers.ts';
import { VCLIP_WALLPAPERS } from '../wallpapers.generated.ts';

// Screen-space NDC quad spanning strictly the top 34% of the viewport (y in [0.32, 1.0])
// regardless of camera pitch, yaw, zoom, orbit, or output aspect ratio (16:9 / 9:16 / 21:9).
const BACKDROP_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  float yBottom = 1.0 - 2.0 * ${WALLPAPER_SKY_RATIO.toFixed(4)};
  gl_Position = vec4(position.x * 2.0, mix(yBottom - 0.004, 1.0, uv.y), 0.9999, 1.0);
}
`;

const BACKDROP_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uRepeat;
uniform vec2 uOffset;
uniform float uFlipX;
uniform vec3 uFogColor;
uniform float uFogFeather;
varying vec2 vUv;
void main() {
  float u = uFlipX > 0.5 ? (1.0 - vUv.x) : vUv.x;
  vec2 uv = vec2(clamp(uOffset.x + u * uRepeat.x, 0.001, 0.999), clamp(uOffset.y + vUv.y * uRepeat.y, 0.001, 0.999));
  vec4 c = texture2D(uMap, uv);
  float edge = smoothstep(0.0, max(0.04, uFogFeather), vUv.y);
  gl_FragColor = vec4(mix(uFogColor, c.rgb, edge), 1.0);
  #include <colorspace_fragment>
}
`;

export interface WallpaperBandHost {
  update: (params: {
    resolved: ResolvedWallpaperState | null; camera: THREE.PerspectiveCamera; fogHex: string;
    gradeSkyHex: string; seed: number; slotIndex: number; parallaxX: number; timeSec: number;
  }) => { active: boolean; tintHex: string; fogTintHex: string };
  dispose: () => void;
}

interface MediaSnap { texture: THREE.Texture; width: number; height: number; avgRgb: { r: number; g: number; b: number } }
interface ImgCacheEntry extends MediaSnap { lastUsed: number }
interface VidCacheEntry { video: HTMLVideoElement; texture: THREE.VideoTexture; avgRgb: { r: number; g: number; b: number }; lastSampleSec: number; lastUsed: number; dispose: () => void }

function sampleHorizonRgb(src: CanvasImageSource, ctx: CanvasRenderingContext2D | null): { r: number; g: number; b: number } {
  if (!ctx) return { r: 120, g: 140, b: 170 };
  try {
    ctx.drawImage(src, 0, 0, 24, 14);
    const d = ctx.getImageData(0, 6, 24, 8).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    return n > 0 ? { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) } : { r: 120, g: 140, b: 170 };
  } catch { return { r: 120, g: 140, b: 170 }; }
}

/**
 * Guaranteed exact 34% upper-band aspect-locked image/video wallpaper renderer (NDC quad z=0.9999).
 * Preloads real images on init and holds the last loaded texture while buffering so legacy flat skies never leak in.
 */
export function createWallpaperBandHost(scene: THREE.Scene): WallpaperBandHost {
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: null }, uRepeat: { value: new THREE.Vector2(1, 1) }, uOffset: { value: new THREE.Vector2(0, 0) },
      uFlipX: { value: 0 }, uFogColor: { value: new THREE.Color('#1f2e44') }, uFogFeather: { value: 0.14 },
    },
    vertexShader: BACKDROP_VERT, fragmentShader: BACKDROP_FRAG, depthTest: true, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -1000; mesh.frustumCulled = false; mesh.visible = false;
  scene.add(mesh);

  const imgCache = new Map<string, ImgCacheEntry>();
  const vidCache = new Map<string, VidCacheEntry>();
  const pending = new Set<string>();
  let lastValid: MediaSnap | null = null;
  const sc = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (sc) { sc.width = 24; sc.height = 14; }
  const sCtx = sc ? sc.getContext('2d', { willReadFrequently: true }) : null;

  const ensureImg = (url: string) => {
    if (!url || imgCache.has(url) || pending.has(url)) return;
    pending.add(url);
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      pending.delete(url);
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter;
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
      const entry: ImgCacheEntry = {
        texture: tex, width: Math.max(16, img.naturalWidth || 1920), height: Math.max(16, img.naturalHeight || 1080),
        avgRgb: sampleHorizonRgb(img, sCtx), lastUsed: performance.now(),
      };
      imgCache.set(url, entry);
      if (!lastValid) lastValid = entry;
      if (imgCache.size > 8) {
        const fk = imgCache.keys().next().value;
        const old = fk ? imgCache.get(fk) : undefined;
        if (fk && old && lastValid?.texture !== old.texture) { old.texture.dispose(); imgCache.delete(fk); }
      }
    };
    img.onerror = () => { pending.delete(url); };
    img.src = url;
  };
  for (const w of VCLIP_WALLPAPERS.filter((x) => (x.kind ?? 'image') === 'image').slice(0, 3)) ensureImg(w.url);

  const ensureVid = (url: string): VidCacheEntry => {
    let e = vidCache.get(url);
    if (!e) {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous'; video.src = url; video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'auto';
      const tex = new THREE.VideoTexture(video);
      tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
      e = { video, texture: tex, avgRgb: { r: 100, g: 124, b: 162 }, lastSampleSec: -99, lastUsed: performance.now(),
        dispose: () => { try { video.pause(); video.removeAttribute('src'); video.load(); } catch { /* ignore */ } tex.dispose(); } };
      vidCache.set(url, e);
      if (vidCache.size > 2) { const fk = vidCache.keys().next().value; if (fk && fk !== url) { vidCache.get(fk)?.dispose(); vidCache.delete(fk); } }
    }
    e.lastUsed = performance.now();
    return e;
  };

  const update: WallpaperBandHost['update'] = ({ resolved, camera, fogHex, gradeSkyHex, seed, slotIndex, parallaxX, timeSec }) => {
    let activeMedia = lastValid, flipX = false, fogBlend01 = 0.45;
    if (resolved?.active && resolved.url) {
      flipX = resolved.flipX; fogBlend01 = resolved.fogBlend01;
      if (resolved.kind === 'video') {
        const entry = ensureVid(resolved.url);
        if (entry.video.duration > 0.1) {
          const target = wrapWallpaperVideoTime(timeSec, resolved.videoStartOffsetSec, entry.video.duration);
          if (entry.video.paused) entry.video.play().catch(() => {});
          if (Math.abs(entry.video.currentTime - target) > 0.45) entry.video.currentTime = target;
        }
        if (entry.video.readyState >= 2) {
          if (Math.abs(timeSec - entry.lastSampleSec) > 0.8) { entry.lastSampleSec = timeSec; entry.avgRgb = sampleHorizonRgb(entry.video, sCtx); }
          activeMedia = { texture: entry.texture, width: Math.max(16, entry.video.videoWidth || 1920), height: Math.max(16, entry.video.videoHeight || 1080), avgRgb: entry.avgRgb };
          lastValid = activeMedia;
        }
      } else {
        ensureImg(resolved.url);
        const entry = imgCache.get(resolved.url);
        if (entry) { entry.lastUsed = performance.now(); activeMedia = entry; lastValid = entry; }
      }
    }
    if (!activeMedia) { mesh.visible = false; return { active: false, tintHex: gradeSkyHex, fogTintHex: fogHex }; }
    const uv = computeAspectLockedCoverUv({
      srcWidth: activeMedia.width, srcHeight: activeMedia.height, dstWidth: Math.max(0.25, camera.aspect),
      dstHeight: WALLPAPER_SKY_RATIO + 0.002, seed, slotIndex, parallaxX, overscanFrac: 0.14, anchorY: 0.36,
    });
    const fogTintHex = blendHexWithRgb(fogHex, activeMedia.avgRgb, 0.78);
    mat.uniforms.uMap.value = activeMedia.texture;
    mat.uniforms.uRepeat.value.set(uv.repeatX, uv.repeatY);
    mat.uniforms.uOffset.value.set(uv.offsetX, uv.offsetY);
    mat.uniforms.uFlipX.value = flipX ? 1 : 0;
    mat.uniforms.uFogColor.value.set(fogTintHex);
    mat.uniforms.uFogFeather.value = Math.max(0.035, Math.min(0.085, fogBlend01 * 0.1));
    mesh.visible = true;
    return { active: true, tintHex: blendHexWithRgb(gradeSkyHex, activeMedia.avgRgb, 0.55), fogTintHex };
  };

  return {
    update,
    dispose: () => {
      imgCache.forEach((e) => e.texture.dispose()); imgCache.clear();
      vidCache.forEach((e) => e.dispose()); vidCache.clear();
      geo.dispose(); mat.dispose(); scene.remove(mesh);
    },
  };
}
