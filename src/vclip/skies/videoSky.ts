import * as THREE from 'three';

export interface VideoSkyEntry {
  video: HTMLVideoElement;
  texture: THREE.VideoTexture;
  avgSkyRgb: { r: number; g: number; b: number };
  lastSampleAtSec: number;
  lastUsed: number;
  dispose: () => void;
}

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uMirrorMode;
uniform float uFlipX;
varying vec2 vUv;
void main() {
  float u = vUv.x;
  if (uFlipX > 0.5) u = 1.0 - u;
  if (uMirrorMode > 0.5) {
    u = 1.0 - abs(mod(u * 2.0, 2.0) - 1.0);
  }
  vec4 c = texture2D(uMap, vec2(u, vUv.y));
  gl_FragColor = vec4(c.rgb, 1.0);
  #include <colorspace_fragment>
}
`;

export function createMirrorSkyShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: null },
      uMirrorMode: { value: 1 },
      uFlipX: { value: 0 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
}

export function createVideoSkyEntry(url: string): VideoSkyEntry {
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.src = url;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  const texture = new THREE.VideoTexture(video);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;

  const entry: VideoSkyEntry = {
    video,
    texture,
    avgSkyRgb: { r: 92, g: 118, b: 158 },
    lastSampleAtSec: -999,
    lastUsed: performance.now(),
    dispose: () => {
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // Ignore cleanup errors
      }
      texture.dispose();
    },
  };
  return entry;
}

const sampleCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
if (sampleCanvas) { sampleCanvas.width = 32; sampleCanvas.height = 18; }
const sampleCtx = sampleCanvas ? sampleCanvas.getContext('2d', { willReadFrequently: true }) : null;

export function sampleVideoHorizonRgb(entry: VideoSkyEntry, timeSec: number): { r: number; g: number; b: number } {
  if (!sampleCanvas || !sampleCtx || entry.video.readyState < 2) return entry.avgSkyRgb;
  if (Math.abs(timeSec - entry.lastSampleAtSec) < 0.75) return entry.avgSkyRgb;
  entry.lastSampleAtSec = timeSec;
  try {
    sampleCtx.drawImage(entry.video, 0, 0, 32, 18);
    const data = sampleCtx.getImageData(0, 4, 32, 10).data;
    let r = 0, g = 0, b = 0, count = 0;
    for (let i = 0; i < data.length; i += 4) { r += data[i]; g += data[i + 1]; b += data[i + 2]; count++; }
    if (count > 0) {
      entry.avgSkyRgb = { r: Math.round(r / count), g: Math.round(g / count), b: Math.round(b / count) };
    }
  } catch {
    // Ignore CORS taint errors
  }
  return entry.avgSkyRgb;
}

export function syncVideoEntryTime(entry: VideoSkyEntry, targetSec: number, isScrubbing: boolean): void {
  const dur = entry.video.duration;
  if (!Number.isFinite(dur) || dur <= 0.1) return;
  const wrapped = ((targetSec % dur) + dur) % dur;
  if (isScrubbing) {
    if (!entry.video.paused) entry.video.pause();
    if (Math.abs(entry.video.currentTime - wrapped) > 0.08) entry.video.currentTime = wrapped;
    return;
  }
  if (entry.video.paused) entry.video.play().catch(() => {});
  if (Math.abs(entry.video.currentTime - wrapped) > 0.45) entry.video.currentTime = wrapped;
}
