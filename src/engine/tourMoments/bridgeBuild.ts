import * as THREE from 'three';

export interface BridgeBuildPropHandle {
  group: THREE.Group;
  update: (clockSec: number, planksPlaced: number, isReady: boolean, dt: number) => void;
  dispose: () => void;
}

function makeNumberPlankTex(num: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const palette = ['#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    ctx.fillStyle = palette[(num - 1) % palette.length];
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 78px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 128, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildBridgeCountProp(plankCount: number): BridgeBuildPropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_bridge_count';
  const totalLen = Math.max(11, plankCount * 2.35);
  const plankLen = totalLen / plankCount;
  const bridgeWidth = 7.6;

  // Scenic shallow blue river strip crossing perpendicular under the bridge
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(24, totalLen - 0.6),
    new THREE.MeshStandardMaterial({
      color: '#0284c7',
      emissive: '#0369a1',
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.85,
    }),
  );
  river.rotation.x = -Math.PI / 2;
  river.position.y = 0.05;
  group.add(river);

  // Side timber stringer beams & stone abutments
  const woodMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.78 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, totalLen + 0.8), woodMat);
    rail.position.set(side * (bridgeWidth * 0.5 + 0.22), 0.34, 0);
    rail.castShadow = true;
    group.add(rail);

    const bank = new THREE.Mesh(new THREE.BoxGeometry(bridgeWidth + 2.2, 0.36, 1.4), stoneMat);
    bank.position.set(0, 0.18, side * (totalLen * 0.5 + 0.55));
    bank.receiveShadow = true;
    group.add(bank);
  }

  // Animated safety boom gate at the front (-z/+z approach edge)
  const gatePivot = new THREE.Group();
  gatePivot.position.set(-bridgeWidth * 0.5 - 0.4, 1.35, totalLen * 0.5 + 1.0);
  const gatePost = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 2.0, 0.5),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }),
  );
  gatePost.position.set(-bridgeWidth * 0.5 - 0.4, 1.0, totalLen * 0.5 + 1.0);
  group.add(gatePost);
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(bridgeWidth + 0.6, 0.28, 0.24),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.2, roughness: 0.35 }),
  );
  arm.position.set((bridgeWidth + 0.6) * 0.5, 0, 0);
  gatePivot.add(arm);
  group.add(gatePivot);

  // Blueprint slots + numbered dropping planks
  const textures: THREE.CanvasTexture[] = [];
  const slots: THREE.Mesh[] = [];
  const planks: Array<{ mesh: THREE.Mesh; y: number; vy: number; landed: boolean }> = [];
  const slotMatBase = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < plankCount; i++) {
    const pz = totalLen * 0.5 - (i + 0.5) * plankLen;
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(bridgeWidth - 0.4, plankLen - 0.26), slotMatBase.clone());
    slot.rotation.x = -Math.PI / 2;
    slot.position.set(0, 0.14, pz);
    group.add(slot);
    slots.push(slot);

    const tex = makeNumberPlankTex(i + 1);
    textures.push(tex);
    const plankMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.08 });
    const plank = new THREE.Mesh(new THREE.BoxGeometry(bridgeWidth - 0.2, 0.36, plankLen - 0.16), plankMat);
    plank.position.set(0, 10, pz);
    plank.visible = false;
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
    planks.push({ mesh: plank, y: 10, vy: 0, landed: false });
  }

  let prevPlaced = 0;
  let gateAngle = 0;

  const update = (clockSec: number, planksPlaced: number, isReady: boolean, dt: number) => {
    if (planksPlaced < prevPlaced) {
      // Loop reset
      planks.forEach((p) => {
        p.mesh.visible = false;
        p.y = 10;
        p.vy = 0;
        p.landed = false;
        p.mesh.position.y = 10;
      });
    }
    prevPlaced = planksPlaced;

    for (let i = 0; i < planks.length; i++) {
      const p = planks[i];
      const slot = slots[i];
      const sm = slot.material as THREE.MeshBasicMaterial;
      if (i < planksPlaced) {
        slot.visible = false;
        if (!p.mesh.visible) {
          p.mesh.visible = true;
          p.y = 9.5;
          p.vy = -2.0;
          p.landed = false;
        }
        if (!p.landed) {
          p.vy -= 30 * dt;
          p.y += p.vy * dt;
          if (p.y <= 0.28) {
            p.y = 0.28;
            p.vy = -p.vy * 0.36;
            if (Math.abs(p.vy) < 1.1) {
              p.vy = 0;
              p.landed = true;
            }
          }
          p.mesh.position.y = p.y;
        }
      } else {
        slot.visible = true;
        sm.opacity = 0.3 + Math.sin(clockSec * 5 + i * 0.7) * 0.25;
      }
    }

    const targetGate = isReady ? Math.PI * 0.46 : 0;
    gateAngle += (targetGate - gateAngle) * Math.min(1, dt * 6.5);
    gatePivot.rotation.z = gateAngle;
  };

  const dispose = () => {
    textures.forEach((t) => t.dispose());
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { group, update, dispose };
}
