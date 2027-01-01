import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { VClipActiveFrameState, VClipColorGrade, VClipMapId, VClipProjectConfig, VClipVehicleId } from '../../sim/vclip/index.ts';
import { DEFAULT_BOY_STYLE, DEFAULT_GIRL_STYLE, computeForwardScrollZ, evaluateCharacterActing, evaluateDirectorFrame, evaluateStoryArcFrame, getColorGradeSpec, isRoadSideHeroAction, resolveAngleProfileForSlot, resolveProjectVisualDna, resolveVClipChaosSlot, type VClipAngleClass } from '../../sim/vclip/index.ts';
import { applyVClipCharacterPose, getVClipActionMoveSpeed, isDuoOnlyVClipAction, isMovingVClipAction, isSittingVClipAction } from '../../vclip/actions/index.ts';
import { createActionPropsHost } from '../../vclip/actions/actionPropsHost.ts';
import { createDuoPropsHost } from '../../vclip/actions/duoPropsHost.ts';
import { applyDuoCharacterStaging } from '../../vclip/actions/duoStaging.ts';
import { updateVClipCamera } from '../../vclip/cameras/index.ts';
import { createVClipCharacterRig } from '../../vclip/characters/index.ts';
import { disposeObject3D } from '../../vclip/disposeObject.ts';
import { createVClipBackdrop } from '../../vclip/stages/index.ts';
import { createVClipRealMapHost } from '../../vclip/stages/realMapHost.ts';
import { createVClipSceneryScatterHost } from '../../vclip/stages/sceneryScatterHost.ts';
import { createVClipSetpiecesHost } from '../../vclip/setpieces/index.ts';
import { createVClipSkyWallpaperHost } from '../../vclip/skies/index.ts';
import { createVClipLivingAmbientHost } from '../../vclip/ambient/livingAmbientHost.ts';
import { createVClipMicroEventsHost } from '../../vclip/vehicles/microEventsHost.ts';
import { createVClipVehicleSwapHost } from '../../vclip/vehicles/swapHost.ts';
import { createVClipWeatherSystem } from '../../vclip/weather/index.ts';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import { loadAdBillboardsConfig } from '../adMediaStore.ts';
import { createVClipDiegeticAdsHost, type VClipAdVisibilitySample } from '../../vclip/ads/index.ts';
import { createBusStopShelter, createParkBench, createStreetLamp } from './mvProps.ts';
import { createWallpaperFirstOrchestrator } from './vclipWallpaperOrchestrator.ts';

export interface VClipStageHandle {
  canvas: HTMLCanvasElement;
  isSoftwareGl: boolean;
  resize: (width: number, height: number, dpr?: number) => void;
  renderAt: (config: VClipProjectConfig, frame: VClipActiveFrameState) => void;
  setAdConfig: (cfg: AdBillboardsConfig) => void;
  getAdSamples: () => VClipAdVisibilitySample[];
  getActiveSponsorInfo: () => { label: string; subtext: string; isFallback: boolean; isExclusive: boolean };
  getContext: () => WebGLRenderingContext | WebGL2RenderingContext;
  dispose: () => void;
}

export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const info = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(info);
  } catch { return false; }
}

/**
 * Thin "Dumb Host" Three.js MV stage enforcing Wallpaper-First (66% textured ground
 * / 34% exact image-or-video wallpaper) consistently across ALL scenes, moving hero
 * cars & walkers physically along the curved road, and keeping swings/props off asphalt.
 */
export function createVClipStage(
  canvas: HTMLCanvasElement, initialWidth: number, initialHeight: number, preserveDrawingBuffer = false,
): VClipStageHandle {
  const isUltraRes = Math.max(initialWidth, initialHeight) > 2560;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isUltraRes, powerPreference: 'high-performance', preserveDrawingBuffer });
  const gl = renderer.getContext();
  const isSoftwareGl = detectSoftwareWebGL(gl);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl && !isUltraRes;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setSize(initialWidth, initialHeight, false);

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2('#1f2e44', 0.0042);
  scene.fog = fog;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const camera = new THREE.PerspectiveCamera(42, initialWidth / Math.max(1, initialHeight), 0.1, 240);
  const hemiLight = new THREE.HemisphereLight('#7fa4cf', '#252936', 0.78);
  const keyLight = new THREE.DirectionalLight('#ffd7a8', 1.8);
  keyLight.position.set(7, 11, 8);
  if (!isSoftwareGl && !isUltraRes) {
    keyLight.castShadow = true; keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -10; keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10; keyLight.shadow.camera.bottom = -10;
  }
  const rimLight = new THREE.DirectionalLight('#7cc4ff', 1.35);
  rimLight.position.set(-7, 5.5, -8);
  scene.add(hemiLight, keyLight, rimLight);

  const backdrop = createVClipBackdrop();
  const { anchors } = backdrop;
  scene.add(backdrop.group);

  const realMapHost = createVClipRealMapHost(scene); const sceneryHost = createVClipSceneryScatterHost(scene);
  const setpiecesHost = createVClipSetpiecesHost(scene); const skyWallpaperHost = createVClipSkyWallpaperHost(scene);
  const ambientHost = createVClipLivingAmbientHost(scene); const microEventsHost = createVClipMicroEventsHost(scene);
  const wpFirst = createWallpaperFirstOrchestrator(scene);
  const bench = createParkBench(); bench.position.set(anchors.benchPosition.x, anchors.benchPosition.y, anchors.benchPosition.z); bench.rotation.y = -Math.PI * 0.5;
  const busStop = createBusStopShelter(); busStop.position.set(anchors.busStopPosition.x, anchors.busStopPosition.y, anchors.busStopPosition.z); busStop.rotation.y = -Math.PI * 0.5;
  scene.add(bench, busStop);
  const lamps = anchors.lampBaseZ.map((bz, idx) => { const l = createStreetLamp(!isSoftwareGl && idx === 1, bz); l.group.position.set(anchors.lampPositionsX, anchors.sidewalkY, bz); scene.add(l.group); return l; });
  const vehicleHost = createVClipVehicleSwapHost(scene, anchors.vehicleOrigin);
  const girlRig = createVClipCharacterRig('girl', DEFAULT_GIRL_STYLE); const boyRig = createVClipCharacterRig('boy', DEFAULT_BOY_STYLE);
  scene.add(girlRig.root, boyRig.root);
  const actionPropsHost = createActionPropsHost(scene); const duoPropsHost = createDuoPropsHost(scene);
  const weatherSys = createVClipWeatherSystem(isSoftwareGl); scene.add(weatherSys.group);

  const adsHost = createVClipDiegeticAdsHost(scene, busStop);
  adsHost.setAdConfig(loadAdBillboardsConfig());
  let latestAdSamples: VClipAdVisibilitySample[] = [];
  let appliedMap: VClipMapId | null = null;
  let appliedGrade: VClipColorGrade | null = null;
  const handTmp = new THREE.Vector3();
  const focusTmp = new THREE.Vector3();
  const resize = (width: number, height: number, dpr = 1) => {
    const safeW = Math.max(2, Math.round(width)), safeH = Math.max(2, Math.round(height));
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(2, dpr));
    renderer.setSize(safeW, safeH, false); camera.aspect = safeW / safeH; camera.updateProjectionMatrix();
  };

  const renderAt = (config: VClipProjectConfig, frame: VClipActiveFrameState) => {
    const seg = frame.segment;
    const dir = evaluateDirectorFrame(config, frame);
    // Keep Wallpaper-First (66% ground / 34% image-or-video wallpaper) active on EVERY scene
    // so legacy setpiece/template skies can NEVER leak in or break the 34% sky ratio.
    setpiecesHost.update('none', frame.timeSec, frame.beatPulse01, seg.colorGrade);
    realMapHost.clear();
    const wpFirstActive = true;

    keyLight.position.set(Math.cos(dir.sunAzimuthRad) * 10, dir.sunElevY, Math.sin(dir.sunAzimuthRad) * 10);
    const chaos = dir.chaosActive ? resolveVClipChaosSlot(config, frame.timeSec) : null;
    const bands = frame.audioBands ?? { bass: frame.beatPulse01, mid: frame.beatPulse01, treble: frame.beatPulse01 };
    const gNow = getColorGradeSpec(seg.colorGrade);
    if (appliedMap !== seg.mapId || appliedGrade !== seg.colorGrade) {
      appliedMap = seg.mapId; appliedGrade = seg.colorGrade;
      backdrop.applyMap(seg.mapId, seg.colorGrade);
      fog.color.set(gNow.fogHex); hemiLight.color.set(gNow.hemiSkyHex); hemiLight.groundColor.set(gNow.hemiGroundHex); hemiLight.intensity = gNow.hemiIntensity;
      keyLight.color.set(gNow.keyHex); rimLight.color.set(gNow.rimHex); renderer.toneMappingExposure = gNow.exposure;
    }
    keyLight.intensity = gNow.keyIntensity * (1 + bands.bass * 0.1); rimLight.intensity = gNow.rimIntensity * (1 + bands.treble * 0.12);
    fog.density = 0.0026;
    backdrop.group.visible = false;

    const action = seg.action;
    const isCar = action === 'drive_cruise' || action === 'car_window_view' || action === 'roll_car_window' || action === 'duo_road_trip';
    const isSit = isSittingVClipAction(action);
    const isMove = isMovingVClipAction(action);
    const heroSpeedMps = isCar ? 14.5 : isMove ? Math.max(0.4, Math.min(6.0, getVClipActionMoveSpeed(action))) : 0;
    const scrollZ = computeForwardScrollZ(frame.timeSec, isCar, isMove, getVClipActionMoveSpeed(action));

    const wpStage = wpFirst.updateStage({ active: wpFirstActive, config, frame, slotIndex: dir.slotIndex, scrollZ, heroSpeedMps, camera });
    // Real forward driving path along the curved road (hero visibly travels forward across the frame!)
    const heroZ = isCar ? (4.8 - frame.segmentProgress01 * 11.2) : isMove ? (1.8 - frame.segmentProgress01 * 3.8) : 0;
    const heroRoadX = wpStage.getCenterXAt(heroZ);
    const heroRoadYaw = wpStage.getYawAt(heroZ);
    const isShoulderAction = !isCar && isRoadSideHeroAction(action);
    const shoulderSide = dir.slotIndex % 2 === 0 ? 1 : -1;
    // Swings, benches, tables, campfires, easels MUST sit strictly outside asphalt (Rule #2 & #3)!
    const heroX = isShoulderAction ? heroRoadX + shoulderSide * (wpStage.roadHalfWidth + 2.85) : heroRoadX;
    const heroYaw = isShoulderAction ? (shoulderSide > 0 ? -Math.PI * 0.35 : Math.PI * 0.35) : heroRoadYaw;

    const heroOrigin = { x: heroX, y: 0, z: heroZ };
    const vehicle = vehicleHost.ensureVehicle((chaos ? chaos.vehicleId : (config.vehicleId ?? 'sedan')) as VClipVehicleId, chaos ? undefined : config.entityVehicleId, chaos ? chaos.carColor : config.carColor, heroOrigin, () => { girlRig.root.parent?.remove(girlRig.root); boyRig.root.parent?.remove(boyRig.root); });
    const pat = config.director?.wardrobePattern;
    girlRig.updateStyle({ ...config.girlStyle, pattern: config.girlStyle.pattern ?? pat });
    boyRig.updateStyle({ ...config.boyStyle, pattern: config.boyStyle.pattern ?? pat });
    for (const l of lamps) l.group.visible = false;
    bench.visible = false; busStop.visible = false;

    const sceneryOnly = Boolean(config.sceneryOnly);
    vehicle.group.visible = isCar && !sceneryOnly;
    if (isCar && !sceneryOnly) {
      const roadAheadYaw = wpStage.getYawAt(heroZ - 5);
      const bodyRoll = Math.max(-0.08, Math.min(0.08, (roadAheadYaw - heroRoadYaw) * 0.85));
      const bumpY = Math.sin(frame.timeSec * 11.5) * 0.018 + Math.sin(frame.timeSec * 4.2) * 0.012;
      vehicle.group.position.set(heroRoadX, bumpY, heroZ);
      vehicle.group.rotation.set(Math.sin(frame.timeSec * 3.1) * 0.008, heroRoadYaw, bodyRoll);
    }
    vehicleHost.animate(frame.timeSec, isCar && !sceneryOnly, scrollZ);

    const ambOn = seg.overrides?.ambientEnabled !== false;
    sceneryHost.update(false, config.director?.seed ?? 202601, dir.slotIndex, seg.worldMapId ?? seg.mapId, scrollZ);
    ambientHost.update({ visible: ambOn, seed: config.director?.seed ?? 202601, slotIndex: dir.slotIndex, mapId: seg.worldMapId ?? seg.mapId, userCameoId: config.cameoEntityId, timeSec: frame.timeSec, scrollZ, skipGround: true });
    microEventsHost.update(dir.microEvent.birdFlock01, frame.timeSec, true);

    const dna = resolveProjectVisualDna(config);
    const attach = (rig: THREE.Group, parent: THREE.Object3D) => { if (rig.parent !== parent) parent.add(rig); };
    const showActors = !sceneryOnly && !(isCar && vehicle.hideActorsInVehicle);
    const isDuoActive = config.cast === 'duo' || isDuoOnlyVClipAction(action);
    girlRig.root.visible = showActors && (isDuoActive || config.cast === 'girl'); boyRig.root.visible = showActors && (isDuoActive || config.cast === 'boy');
    const sx = dna?.silhouetteScaleX ?? 1, sy = dna?.silhouetteScaleY ?? 1;
    girlRig.root.scale.set(sx, sy, sx); boyRig.root.scale.set(sx, sy, sx);
    const hideDupProp = action === 'smash_guitar' || action === 'play_guitar_solo' || action === 'play_electric_guitar' || action === 'duo_band_jam' || action === 'duo_duet_music' || action === 'drop_umbrella' || action === 'duo_umbrella' || action === 'duo_rain_argue' || action === 'duo_share_earphone';
    girlRig.setInVehicle(isCar); boyRig.setInVehicle(isCar); girlRig.setActionPropHidden(hideDupProp); boyRig.setActionPropHidden(hideDupProp);
    const arc = evaluateStoryArcFrame(config.storyArcId, seg, frame.segmentProgress01);
    const paceMul = arc.speedRampMul * (dna?.bpmPacingMul ?? 1);
    const actT = frame.timeSec * paceMul;
    const localSec = Math.max(0, (frame.timeSec - (chaos ? chaos.slotStartSec : seg.startSec)) * paceMul);
    const propStyle = config.cast === 'boy' ? config.boyStyle : config.girlStyle;
    const vehColor = chaos ? chaos.carColor : config.carColor;
    const effAnchors = { ...anchors, actorOrigin: { x: heroX, y: 0.02, z: heroZ }, actorSittingOrigin: { x: heroX, y: 0.02, z: heroZ }, vehicleOrigin: { x: heroRoadX, y: 0, z: heroZ } };
    if (isCar) {
      if (config.cast === 'girl') { attach(girlRig.root, vehicle.seatAnchor); girlRig.root.position.set(0, 0, 0); girlRig.root.rotation.set(0, 0, 0); }
      else if (config.cast === 'boy') { attach(boyRig.root, vehicle.seatAnchor); boyRig.root.position.set(0, 0, 0); boyRig.root.rotation.set(0, 0, 0); }
      else { attach(boyRig.root, vehicle.seatAnchor); attach(girlRig.root, vehicle.passengerAnchor); boyRig.root.position.set(0, 0, 0); boyRig.root.rotation.set(0, 0, 0); girlRig.root.position.set(0, 0, 0); girlRig.root.rotation.set(0, 0, 0); }
      applyVClipCharacterPose(girlRig, action, actT, frame.beatPulse01, 0, bands.mid, localSec); applyVClipCharacterPose(boyRig, action, actT, frame.beatPulse01, 0.4, bands.mid, localSec);
      actionPropsHost.update(action, girlRig.root.position, girlRig.root.rotation.y, actT, false); duoPropsHost.update(action, 0, effAnchors, actT, false);
      girlRig.applyActing(evaluateCharacterActing(frame.timeSec, seg.sectionKind, action, Boolean(frame.activeLyric), bands.mid, 0, undefined, config.moodId)); boyRig.applyActing(evaluateCharacterActing(frame.timeSec, seg.sectionKind, action, Boolean(frame.activeLyric), bands.mid, 1.35, undefined, config.moodId));
    } else {
      attach(girlRig.root, scene); attach(boyRig.root, scene);
      applyDuoCharacterStaging(action, isSit, isDuoActive, heroX, effAnchors, frame.timeSec, girlRig, boyRig, localSec, isMove);
      if (isShoulderAction) { if (girlRig.root.visible) { girlRig.root.position.x = heroX + (isDuoActive ? -0.45 : 0); girlRig.root.position.z = heroZ; girlRig.root.rotation.y = heroYaw; } if (boyRig.root.visible) { boyRig.root.position.x = heroX + (isDuoActive ? 0.45 : 0); boyRig.root.position.z = heroZ; boyRig.root.rotation.y = heroYaw; } }
      applyVClipCharacterPose(girlRig, action, actT, frame.beatPulse01, 0, bands.mid, localSec); applyVClipCharacterPose(boyRig, action, actT, frame.beatPulse01, 1.35, bands.mid, localSec);
      const propRig = config.cast === 'boy' ? boyRig : girlRig;
      propRig.getRightHandWorldPos(handTmp);
      actionPropsHost.update(action, propRig.root.position, propRig.root.rotation.y, actT, showActors, localSec, propStyle.propColor, handTmp, vehColor, bands, frame.beatPulse01);
      duoPropsHost.update(action, heroX, effAnchors, actT, showActors && isDuoActive, propStyle.propColor, vehColor, localSec, bands, frame.beatPulse01);
      girlRig.applyActing(evaluateCharacterActing(frame.timeSec, seg.sectionKind, action, Boolean(frame.activeLyric), bands.mid, 0, undefined, config.moodId)); boyRig.applyActing(evaluateCharacterActing(frame.timeSec, seg.sectionKind, action, Boolean(frame.activeLyric), bands.mid, 1.35, undefined, config.moodId));
      girlRig.updatePropOrientation(); boyRig.updatePropOrientation();
    }

    weatherSys.group.visible = true;
    weatherSys.update(seg.weather, actT, bands.treble);
    const angleProf = resolveAngleProfileForSlot(config.director?.seed ?? 202601, dir.slotIndex, seg.overrides?.angleClass as VClipAngleClass | undefined);
    const camTrackZ = isCar ? heroZ * 0.42 : heroZ;
    const camAnchors = isCar ? { ...effAnchors, vehicleOrigin: { x: heroRoadX * 0.65, y: 0, z: camTrackZ } } : effAnchors;
    updateVClipCamera(camera, dir.activeCamera, action, frame.segmentProgress01, frame.timeSec, frame.beatPulse01, canvas.height > canvas.width, camAnchors, bands.bass, angleProf);
    focusTmp.set(isCar ? heroRoadX * 0.65 : heroX, isCar ? 1.24 : 1.18, camTrackZ);
    adsHost.setVisible?.(false);
    const res = wpFirst.applyCameraAndBackdrop({ active: true, config, frame, slotIndex: dir.slotIndex, camera, focusPos: focusTmp, isPortrait: canvas.height > canvas.width, hemiLight, fogHex: gNow.fogHex, gradeSkyHex: gNow.hemiSkyHex });
    skyWallpaperHost.update(null, camera.position, gNow.fogHex, gNow.hemiSkyHex, frame.timeSec, false);
    latestAdSamples = res.adSamples;
    const skyBase = res.wpActive ? res.fogTintHex : gNow.fogHex;
    fog.color.set(skyBase); scene.background = new THREE.Color(skyBase);
    renderer.render(scene, camera);
  };

  const dispose = () => {
    wpFirst.dispose(); adsHost.dispose(); actionPropsHost.dispose(); duoPropsHost.dispose(); girlRig.dispose(); boyRig.dispose(); vehicleHost.dispose();
    ambientHost.dispose(); sceneryHost.dispose(); microEventsHost.dispose(); setpiecesHost.dispose(); realMapHost.dispose(); skyWallpaperHost.dispose();
    disposeObject3D(bench); disposeObject3D(busStop); lamps.forEach((l) => disposeObject3D(l.group));
    weatherSys.dispose(); backdrop.dispose(); envTex.dispose(); pmrem.dispose(); renderer.dispose();
    if (!preserveDrawingBuffer) renderer.forceContextLoss();
  };
  return {
    canvas, isSoftwareGl, resize, renderAt, dispose,
    setAdConfig: (cfg) => { adsHost.setAdConfig(cfg); wpFirst.setAdConfig(cfg); }, getAdSamples: () => latestAdSamples,
    getActiveSponsorInfo: () => wpFirst.getActiveSponsorInfo(), getContext: () => gl,
  };
}
