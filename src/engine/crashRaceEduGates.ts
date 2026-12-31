import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import type { CrashEduGateOption, CrashEduQuestion, CrashRacePlan } from '../sim/crashRace/index.ts';
import { createAdBillboardRig, type AdBillboardRig } from './adBillboards3d.ts';
import { spawnPluginPropMesh } from './crashRaceTextures.ts';

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGateHeaderTexture(gate: CrashEduGateOption, lang: 'id' | 'en'): THREE.CanvasTexture {
  const actionTxt = gate.action === 'comment' ? (lang === 'id' ? 'KOMEN' : 'COMMENT') : gate.action === 'like' ? 'LIKE' : 'SUBSCRIBE';
  const label = lang === 'id' ? gate.labelId : gate.labelEn;
  return makeCanvasTexture(384, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = gate.colorHex;
    ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    ctx.fillRect(16, 16, w - 32, 42);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillText(actionTxt, w * 0.5, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${label.length > 6 ? 44 : 68}px system-ui, sans-serif`;
    ctx.strokeStyle = 'rgba(15,23,42,0.85)';
    ctx.lineWidth = 6;
    ctx.strokeText(label, w * 0.5, 108, w - 40);
    ctx.fillText(label, w * 0.5, 108, w - 40);
  });
}

function makeQuestionBannerTexture(q: CrashEduQuestion, lang: 'id' | 'en'): THREE.CanvasTexture {
  const title = lang === 'id' ? q.promptId : q.promptEn;
  return makeCanvasTexture(1024, 148, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = q.targetColorHex;
    ctx.fillRect(18, 18, 28, h - 36);
    ctx.fillRect(w - 46, 18, 28, h - 36);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 62px system-ui, sans-serif';
    ctx.fillText(title, w * 0.5, h * 0.52, w - 120);
  });
}

/**
 * Builds crisp 3-lane education answer gates using real prop plugins
 * (letter_block, number_block, shape_block, color_tunnel) + giant overhead sponsor gantry
 * whose support legs always sit strictly outside the road guardrails.
 */
export function buildCrashEduGatesAndGantry(
  trackGroup: THREE.Group,
  plan: CrashRacePlan,
  baseY: number,
  adItems: readonly AdBillboardItem[],
): { adRigs: AdBillboardRig[]; textures: THREE.Texture[] } {
  const adRigs: AdBillboardRig[] = [];
  const textures: THREE.Texture[] = [];
  const activeAds = adItems.length > 0 ? adItems : [DEFAULT_EMPTY_WASH_AD_ITEM];
  const deckW = plan.roadHalfWidth * 2;

  // Single centered overhead sponsor gantry right above the start straightaway (legs outside road!)
  const startGantry = createAdBillboardRig(
    { ...activeAds[0], scale: 1.0 },
    true,
    false,
    'shorts_gate',
  );
  // Compute scale so poleHalfSpan (5.6m base) plants both legs well outside the road deck & red/white curbs
  const gantryScale = (deckW * 0.5 + 3.8) / 5.6;
  startGantry.group.scale.setScalar(gantryScale);
  // Placed ahead at z=70 so the full billboard sits cleanly BELOW the top-center guess prompt card at race start
  startGantry.group.position.set(0, baseY - 0.15, 70);
  // Face -Z toward oncoming racers/camera (doubleSided = true shows clearly from both sides)
  trackGroup.add(startGantry.group);
  adRigs.push(startGantry);

  if (plan.variant !== 'edu' || !plan.eduQuestions) {
    return { adRigs, textures };
  }

  const pillarMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.42, metalness: 0.4 });
  const gateWidth = 6.2;

  for (const q of plan.eduQuestions) {
    // Question overhead header spanning all 3 lanes
    const qTex = makeQuestionBannerTexture(q, plan.lang);
    textures.push(qTex);
    const qGeo = new THREE.BoxGeometry(deckW - 1.2, 2.7, 0.7);
    const qMat = new THREE.MeshBasicMaterial({ map: qTex });
    const qMesh = new THREE.Mesh(qGeo, [pillarMat, pillarMat, pillarMat, pillarMat, qMat, qMat]);
    qMesh.position.set(0, baseY + 8.6, q.z);
    trackGroup.add(qMesh);

    for (const s of [-1, 1]) {
      const sidePole = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9.8, 0.65), pillarMat);
      sidePole.position.set(s * (deckW * 0.5 + 0.5), baseY + 4.9, q.z);
      trackGroup.add(sidePole);
    }

    // 3 answer lane gates
    for (const gate of q.gates) {
      const gTex = makeGateHeaderTexture(gate, plan.lang);
      textures.push(gTex);
      const panelGeo = new THREE.BoxGeometry(gateWidth, 2.35, 0.55);
      const panelMat = new THREE.MeshBasicMaterial({ map: gTex });
      const panel = new THREE.Mesh(panelGeo, [pillarMat, pillarMat, pillarMat, pillarMat, panelMat, panelMat]);
      panel.position.set(gate.laneX, baseY + 5.75, q.z);
      trackGroup.add(panel);

      // Colored lane guide strip leading straight into the gate so viewers spot each option instantly
      const guideMat = new THREE.MeshStandardMaterial({
        color: gate.colorHex,
        emissive: gate.colorHex,
        emissiveIntensity: 0.25,
        roughness: 0.55,
      });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(gateWidth - 0.5, 0.08, 16), guideMat);
      strip.position.set(gate.laneX, baseY + 0.05, q.z - 8.5);
      trackGroup.add(strip);

      // Spawn the real 3D edu prop plugin (`letter_block`, `number_block`, `shape_block`, `color_tunnel`)
      if (gate.propId === 'color_tunnel') {
        const tunnel = new THREE.Mesh(
          new THREE.TorusGeometry(2.55, 0.42, 12, 24, Math.PI),
          new THREE.MeshStandardMaterial({
            color: gate.colorHex,
            emissive: gate.colorHex,
            emissiveIntensity: 0.3,
            roughness: 0.32,
          }),
        );
        tunnel.position.set(gate.laneX, baseY + 0.1, q.z - 0.3);
        trackGroup.add(tunnel);
      } else {
        const prop = spawnPluginPropMesh(gate.propId, { x: gate.laneX, y: baseY, z: q.z - 0.4 }, gate.variantId, gate.colorHex);
        if (prop) {
          prop.root.position.set(gate.laneX, baseY + 1.0, q.z - 0.4);
          prop.root.scale.setScalar(gate.propId === 'shape_block' ? 1.65 : 1.55);
          // Turn block front face toward oncoming racers (-Z camera)
          prop.root.rotation.y = Math.PI;
          trackGroup.add(prop.root);
        }
      }
    }

    // Add a compact sponsor billboard perched outside the road right beside each checkpoint
    const side = q.index % 2 === 0 ? 1 : -1;
    const adRig = createAdBillboardRig({ ...activeAds[(q.index + 1) % activeAds.length], scale: 0.92 }, true, false, 'side');
    adRig.group.position.set(side * (deckW * 0.5 + 7.2), baseY - 0.2, q.z + 2);
    adRig.group.rotation.y = side * -0.4;
    trackGroup.add(adRig.group);
    adRigs.push(adRig);
  }

  return { adRigs, textures };
}
