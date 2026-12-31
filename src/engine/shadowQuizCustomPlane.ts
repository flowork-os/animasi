import * as THREE from 'three';

export interface CustomImageStandHandle {
  group: THREE.Group;
  setSilhouetteMode: (asSilhouette: boolean) => void;
  dispose: () => void;
}

/**
 * Builds a double-sided rotating 3D stand for a user-uploaded custom quiz image.
 * Transparent PNGs automatically turn into crisp obsidian black silhouettes via `source-in`,
 * while opaque JPG/WebP photos display a sleek mystery silhouette plaque with a glowing `?` rim.
 */
export function createCustomImageStand(imageUrl: string | null, accentHex = '#38bdf8'): CustomImageStandHandle {
  const group = new THREE.Group();
  const planeGeo = new THREE.PlaneGeometry(3.4, 3.4);
  const frameGeo = new THREE.BoxGeometry(3.65, 3.65, 0.16);
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#0f172a', emissive: accentHex, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.4,
  });
  const frameMesh = new THREE.Mesh(frameGeo, frameMat);
  frameMesh.position.y = 2.0;
  group.add(frameMesh);

  let revealTex: THREE.Texture | null = null;
  let silTex: THREE.Texture | null = null;

  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = 256;
  fallbackCanvas.height = 256;
  const fCtx = fallbackCanvas.getContext('2d');
  if (fCtx) {
    fCtx.fillStyle = '#0b1220';
    fCtx.fillRect(0, 0, 256, 256);
    fCtx.fillStyle = '#f59e0b';
    fCtx.font = 'bold 148px sans-serif';
    fCtx.textAlign = 'center';
    fCtx.textBaseline = 'middle';
    fCtx.fillText('?', 128, 134);
  }
  const placeholderTex = new THREE.CanvasTexture(fallbackCanvas);
  placeholderTex.colorSpace = THREE.SRGBColorSpace;

  const faceMat = new THREE.MeshBasicMaterial({
    map: placeholderTex,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const faceFront = new THREE.Mesh(planeGeo, faceMat);
  faceFront.position.set(0, 2.0, 0.1);
  const faceBack = new THREE.Mesh(planeGeo, faceMat);
  faceBack.position.set(0, 2.0, -0.1);
  faceBack.rotation.y = Math.PI;
  group.add(faceFront, faceBack);

  let isSil = true;

  const applyTex = () => {
    faceMat.map = isSil ? (silTex ?? placeholderTex) : (revealTex ?? placeholderTex);
    faceMat.needsUpdate = true;
    frameMat.emissiveIntensity = isSil ? 0.22 : 0.65;
  };

  if (imageUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = 512;
      const h = 512;
      const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const drawW = aspect >= 1 ? w : w * aspect;
      const drawH = aspect >= 1 ? h / aspect : h;
      const dx = (w - drawW) * 0.5;
      const dy = (h - drawH) * 0.5;

      const revCanvas = document.createElement('canvas');
      revCanvas.width = w;
      revCanvas.height = h;
      const rCtx = revCanvas.getContext('2d');
      let hasTransparency = false;
      if (rCtx) {
        rCtx.clearRect(0, 0, w, h);
        rCtx.drawImage(img, dx, dy, drawW, drawH);
        try {
          const sample = rCtx.getImageData(8, 8, 16, 16).data;
          for (let i = 3; i < sample.length; i += 4) {
            if (sample[i] < 220) { hasTransparency = true; break; }
          }
        } catch {
          hasTransparency = false;
        }
      }
      revealTex = new THREE.CanvasTexture(revCanvas);
      revealTex.colorSpace = THREE.SRGBColorSpace;

      const silCanvas = document.createElement('canvas');
      silCanvas.width = w;
      silCanvas.height = h;
      const sCtx = silCanvas.getContext('2d');
      if (sCtx) {
        if (hasTransparency) {
          sCtx.drawImage(img, dx, dy, drawW, drawH);
          sCtx.globalCompositeOperation = 'source-in';
          sCtx.fillStyle = '#06090f';
          sCtx.fillRect(0, 0, w, h);
          sCtx.globalCompositeOperation = 'source-over';
          // Hide opaque backing box so transparent PNG silhouettes float cleanly
          frameMesh.visible = false;
        } else {
          // Opaque photo: show sleek mystery dark shadow card with glowing "?" mark
          sCtx.fillStyle = '#0b1220';
          sCtx.fillRect(0, 0, w, h);
          sCtx.strokeStyle = '#fbbf24';
          sCtx.lineWidth = 12;
          sCtx.strokeRect(18, 18, w - 36, h - 36);
          sCtx.fillStyle = '#fbbf24';
          sCtx.font = 'bold 260px sans-serif';
          sCtx.textAlign = 'center';
          sCtx.textBaseline = 'middle';
          sCtx.fillText('?', 256, 270);
          frameMesh.visible = true;
        }
      }
      silTex = new THREE.CanvasTexture(silCanvas);
      silTex.colorSpace = THREE.SRGBColorSpace;
      applyTex();
    };
    img.src = imageUrl;
  }

  return {
    group,
    setSilhouetteMode(asSilhouette: boolean) {
      if (isSil === asSilhouette) return;
      isSil = asSilhouette;
      applyTex();
    },
    dispose() {
      placeholderTex.dispose();
      revealTex?.dispose();
      silTex?.dispose();
      planeGeo.dispose();
      frameGeo.dispose();
      frameMat.dispose();
      faceMat.dispose();
    },
  };
}
