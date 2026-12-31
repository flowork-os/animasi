import type { AdModeKey } from '../../sim/adPlatform.ts';

export type ModalTab = 'ads' | 'policy' | 'proof';

export const FRAME_SWATCHES = [
  '#f59e0b',
  '#38bdf8',
  '#a855f7',
  '#ef4444',
  '#10b981',
  '#ec4899',
  '#f8fafc',
];

export const MODE_SHORT_LABEL: Record<AdModeKey, string> = {
  colors: 'Warna',
  spell: 'Eja',
  az: 'A→Z',
  shapes: 'Shape',
  quiz: 'Quiz',
  manual: 'Manual',
  vclip: 'VClip',
};

export function readMediaDimensions(
  file: File,
  kind: 'image' | 'video',
): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    if (typeof URL === 'undefined') {
      resolve({});
      return;
    }
    const tmpUrl = URL.createObjectURL(file);
    const done = (w?: number, h?: number) => {
      URL.revokeObjectURL(tmpUrl);
      resolve({
        width: w && w > 0 ? Math.round(w) : undefined,
        height: h && h > 0 ? Math.round(h) : undefined,
      });
    };
    if (kind === 'image') {
      const img = new Image();
      img.onload = () => done(img.naturalWidth, img.naturalHeight);
      img.onerror = () => done();
      img.src = tmpUrl;
    } else {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => done(v.videoWidth, v.videoHeight);
      v.onerror = () => done();
      v.src = tmpUrl;
    }
  });
}

export function triggerTextDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
