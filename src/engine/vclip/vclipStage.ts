import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { VClipActiveFrameState, VClipColorGrade, VClipMapId, VClipProjectConfig, VClipVehicleId } from '../../sim/vclip/index.ts';
import { DEFAULT_BOY_STYLE, DEFAULT_GIRL_STYLE, computeForwardScrollZ, evaluateCharacterActing, evaluateDirectorFrame, evaluateStoryArcFrame, getColorGradeSpec, getVClipSetpieceMeta, resolveActiveWallpaper, resolveAngleProfileForSlot, resolveVClipChaosSlot, type VClipAngleClass } from '../../sim/vclip/index.ts';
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
 * Thin "Dumb Host" Three.js MV stage uniting procedural stages, 25 real maps,
 * 6 hero setpieces, real entities, cameos, micro-events, director cuts, weather, and ads.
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
  const fog = new THREE.FogExp2('#1f2e44', 0.024);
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

  const realMapHost = createVClipRealMapHost(scene);
  const sceneryHost = createVClipSceneryScatterHost(scene);
  const setpiecesHost = createVClipSetpiecesHost(scene);
  const skyWallpaperHost = createVClipSkyWallpaperHost(scene);
  const ambientHost = createVClipLivingAmbientHost(scene);
  const microEventsHost = createVClipMicroEventsHost(scene);

  const bench = createParkBench();
  bench.position.set(anchors.benchPosition.x, anchors.benchPosition.y, anchors.benchPosition.z);
  bench.rotation.y = -Math.PI * 0.5;
  const busStop = createBusStopShelter();
  busStop.position.set(anchors.busStopPosition.x, anchors.busStopPosition.y, anchors.busStopPosition.z);
  busStop.rotation.y = -Math.PI * 0.5;
  scene.add(bench, busStop);

  const lamps = anchors.lampBaseZ.map((bz, idx) => {
    const l = createStreetLamp(!isSoftwareGl && idx === 1, bz);
    l.group.position.set(anchors.lampPositionsX, anchors.sidewalkY, bz);
    scene.add(l.group);
    return l;
  });

  const vehicleHost = createVClipVehicleSwapHost(scene, anchors.vehicleOrigin);
  const girlRig = createVClipCharacterRig('girl', DEFAULT_GIRL_STYLE);
  const boyRig = createVClipCharacterRig('boy', DEFAULT_BOY_STYLE);
  scene.add(girlRig.root, boyRig.root);

  const actionPropsHost = createActionPropsHost(scene); const duoPropsHost = createDuoPropsHost(scene);
  const weatherSys = createVClipWeatherSystem(isSoftwareGl); scene.add(weatherSys.group);

  const adsHost = createVClipDiegeticAdsHost(scene, busStop);
  adsHost.setAdConfig(loadAdBillboardsConfig());
  let latestAdSamples: VClipAdVisibilitySample[] = [];
  let appliedMap: VClipMapId | null = null;
  let appliedGrade: VClipColorGrade | null = null;
  const handTmp = new THREE.Vector3();
  const resize = (width: number, height: number, dpr = 1) => {
    const safeW = Math.max(2, Math.round(width)), safeH = Math.max(2, Math.round(height));
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(2, dpr));
    renderer.setSize(safeW, safeH, false); camera.aspect = safeW / safeH; camera.updateProjectionMatrix();
  };

  const renderAt = (config: VClipProjectConfig, frame: VClipActiveFrameState) => {
    const seg = frame.segment;
    const dir = evaluateDirectorFrame(config, frame);
    const effSetpiece = dir.effectiveSetpieceId;
    const setpieceActive = setpiecesHost.update(effSetpiece, frame.timeSec, frame.beatPulse01, seg.colorGrade);
    const setpieceMeta = getVClipSetpieceMeta(effSetpiece);
    const realMapRes = !setpieceActive && seg.worldMapId ? realMapHost.mount(seg.worldMapId, seg.colorGrade, { seed: config.director?.seed ?? 202601, slotIndex: dir.slotIndex, action: seg.action, spotFilter: seg.spotZone, spotId: seg.spotId, spotOffset: seg.spotOffset }) : null;
    const realMapActive = Boolean(realMapRes?.active);
    if (!realMapActive) realMapHost.clear();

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
    fog.density = setpieceActive ? 0.012 : gNow.isNight ? 0.022 : 0.013;

    backdrop.group.visible = !setpieceActive && !realMapActive;
    const vehicle = vehicleHost.ensureVehicle((chaos ? chaos.vehicleId : (config.vehicleId ?? 'sedan')) as VClipVehicleId, chaos ? undefined : config.entityVehicleId, chaos ? chaos.carColor : config.carColor, anchors.vehicleOrigin, () => { girlRig.root.parent?.remove(girlRig.root); boyRig.root.parent?.remove(boyRig.root); });
    const pat = config.director?.wardrobePattern;
    girlRig.updateStyle({ ...config.girlStyle, pattern: config.girlStyle.pattern ?? pat });
    boyRig.updateStyle({ ...config.boyStyle, pattern: config.boyStyle.pattern ?? pat });
    const action = seg.action;
    const isCar = !setpieceActive && (action === 'drive_cruise' || action === 'car_window_view' || action === 'roll_car_window');
    const isSit = isSittingVClipAction(action);
    const isMove = isMovingVClipAction(action);
    const scrollZ = computeForwardScrollZ(frame.timeSec, isCar, isMove, getVClipActionMoveSpeed(action));
    if (realMapActive) realMapHost.update(frame.timeSec, frame.beatPulse01, scrollZ);
    if (!setpieceActive && !realMapActive) backdrop.updateScroll(scrollZ, frame.timeSec, frame.beatPulse01);
    for (const l of lamps) {
      l.group.visible = !setpieceActive && !realMapActive;
      l.group.position.z = (((l.baseZ - scrollZ) + 20) % 40 + 40) % 40 - 20;
      l.bulbMat.emissiveIntensity = (1.9 + bands.bass * 0.75) * dir.microEvent.lampFlickerMul;
      if (l.light) l.light.intensity = (16 + bands.bass * 6) * dir.microEvent.lampFlickerMul;
    }

    bench.visible = isSit && !setpieceActive;
    busStop.visible = !isCar && !setpieceActive && !realMapActive;
    vehicle.group.visible = isCar;
    vehicleHost.animate(frame.timeSec, isCar, scrollZ);
    if (!isCar) {
      bench.position.z = anchors.benchPosition.z;
      busStop.position.z = isMove ? (((anchors.busStopPosition.z - scrollZ + 26) % 52) + 52) % 52 - 26 : anchors.busStopPosition.z;
    }

    const ambOn = seg.overrides?.ambientEnabled !== false;
    sceneryHost.update(!setpieceActive && !realMapActive, config.director?.seed ?? 202601, dir.slotIndex, seg.worldMapId ?? seg.mapId, scrollZ);
    ambientHost.update({ visible: !setpieceActive && ambOn, seed: config.director?.seed ?? 202601, slotIndex: dir.slotIndex, mapId: seg.worldMapId ?? seg.mapId, userCameoId: config.cameoEntityId, timeSec: frame.timeSec, scrollZ });
    microEventsHost.update(dir.microEvent.birdFlock01, frame.timeSec, !setpieceActive);

    const attach = (rig: THREE.Group, parent: THREE.Object3D) => { if (rig.parent !== parent) parent.add(rig); };
    const showActors = !(isCar && vehicle.hideActorsInVehicle);
    const isDuoActive = config.cast === 'duo' || isDuoOnlyVClipAction(action);
    girlRig.root.visible = showActors && (isDuoActive || config.cast === 'girl');
    boyRig.root.visible = showActors && (isDuoActive || config.cast === 'boy');
    const hideDupProp = action === 'smash_guitar' || action === 'play_guitar_solo' || action === 'play_electric_guitar' || action === 'duo_band_jam' || action === 'duo_duet_music' || action === 'drop_umbrella' || action === 'duo_umbrella' || action === 'duo_rain_argue' || action === 'duo_share_earphone';
    girlRig.setInVehicle(isCar); boyRig.setInVehicle(isCar);
    girlRig.setActionPropHidden(hideDupProp); boyRig.setActionPropHidden(hideDupProp);
    const arc = evaluateStoryArcFrame(config.storyArcId, seg, frame.segmentProgress01);
    const actT = frame.timeSec * arc.speedRampMul;
    const localSec = Math.max(0, (frame.timeSec - (chaos ? chaos.slotStartSec : seg.startSec)) * arc.speedRampMul);
    const propStyle = config.cast === 'boy' ? config.boyStyle : config.girlStyle;
    const vehColor = chaos ? chaos.carColor : config.carColor;

    if (isCar) {
      if (config.cast === 'girl') { attach(girlRig.root, vehicle.seatAnchor); girlRig.root.position.set(0, 0, 0); girlRig.root.rotation.set(0, 0, 0); }
      else if (config.cast === 'boy') { attach(boyRig.root, vehicle.seatAnchor); boyRig.root.position.set(0, 0, 0); boyRig.root.rotation.set(0, 0, 0); }
      else { attach(boyRig.root, vehicle.seatAnchor); attach(girlRig.root, vehicle.passengerAnchor); boyRig.root.position.set(0, 0, 0); boyRig.root.rotation.set(0, 0, 0); girlRig.root.position.set(0, 0, 0); girlRig.root.rotation.set(0, 0, 0); }
      applyVClipCharacterPose(girlRig, action, actT, frame.beatPulse01, 0, bands.mid, localSec); applyVClipCharacterPose(boyRig, action, actT, frame.beatPulse01, 0.4, bands.mid, localSec);
      actionPropsHost.update(action, girlRig.root.position, girlRig.root.rotation.y, actT, false); duoPropsHost.update(action, 0, anchors, actT, false);
      girlRig.applyActing(evaluateCharacterActing(frame.timeSec, seg.sectionKind, action, Boolean(frame.activeLyric), bands.mid, 0, undefined, config.moodId)); boyRig.applyActing(evaluateCharacterActing(frame.timeSec, seg.sectionKind, action, Boolean(frame.activeLyric), bands.mid, 1.35, undefined, config.moodId));
    } else {
      attach(girlRig.root, scene); attach(boyRig.root, scene);
      const sitX = setpieceActive && effSetpiece === 'train_sunset' ? 1.85 : anchors.actorSittingOrigin.x;
      applyDuoCharacterStaging(action, isSit, isDuoActive, sitX, anchors, frame.timeSec, girlRig, boyRig, localSec, isMove);
      applyVClipCharacterPose(girlRig, action, actT, frame.beatPulse01, 0, bands.mid, localSec); applyVClipCharacterPose(boyRig, action, actT, frame.beatPulse01, 1.35, bands.mid, localSec);
      const propRig = config.cast === 'boy' ? boyRig : girlRig;
      propRig.getRightHandWorldPos(handTmp);
      actionPropsHost.update(action, propRig.root.position, propRig.root.rotation.y, actT, showActors, localSec, propStyle.propColor, handTmp, vehColor, bands, frame.beatPulse01);
      duoPropsHost.update(action, sitX, anchors, actT, showActors && isDuoActive, propStyle.propColor, vehColor, localSec, bands, frame.beatPulse01);
      girlRig.applyActing(evaluateCharacterActing(frame.timeSec, seg.sectionKind, action, Boolean(frame.activeLyric), bands.mid, 0, undefined, config.moodId)); boyRig.applyActing(evaluateCharacterActing(frame.timeSec, seg.sectionKind, action, Boolean(frame.activeLyric), bands.mid, 1.35, undefined, config.moodId));
      girlRig.updatePropOrientation(); boyRig.updatePropOrientation();
    }
    const showWeather = !setpieceActive || setpieceMeta.allowOutdoorWeather; weatherSys.group.visible = showWeather;
    if (showWeather) weatherSys.update(seg.weather, frame.timeSec * evaluateStoryArcFrame(config.storyArcId, seg, frame.segmentProgress01).speedRampMul, bands.treble);
    const angleProf = resolveAngleProfileForSlot(config.director?.seed ?? 202601, dir.slotIndex, seg.overrides?.angleClass as VClipAngleClass | undefined);
    updateVClipCamera(camera, dir.activeCamera, action, frame.segmentProgress01, frame.timeSec, frame.beatPulse01, canvas.height > canvas.width, anchors, bands.bass, angleProf);
    // Keep live sky wallpaper active even inside setpieces so see-through windows show real sky/video!
    const wpBase = config.director?.wallpaper;
    const wpSettings = seg.overrides?.wallpaperId ? { ...(wpBase ?? { mode: 'file' as const }), mode: 'file' as const, wallpaperId: seg.overrides.wallpaperId } : wpBase;
    const resolvedWp = resolveActiveWallpaper(wpSettings, config.director?.seed ?? 202601, dir.slotIndex);
    const wpState = skyWallpaperHost.update(resolvedWp, camera.position, gNow.fogHex, gNow.hemiSkyHex, frame.timeSec, false);
    realMapHost.setSkyVisible(!wpState.active);
    backdrop.setSkyVisible(!wpState.active);
    if (wpState.active) hemiLight.color.set(wpState.tintHex); else hemiLight.color.set(gNow.hemiSkyHex);
    latestAdSamples = adsHost.update(config, frame, camera, busStop, vehicle.group, vehicle.doorAnchorX, vehicle.doorAnchorY, isCar, effSetpiece, scrollZ);
    renderer.render(scene, camera);
  };

  const dispose = () => {
    adsHost.dispose(); actionPropsHost.dispose(); duoPropsHost.dispose(); girlRig.dispose(); boyRig.dispose(); vehicleHost.dispose();
    ambientHost.dispose(); sceneryHost.dispose(); microEventsHost.dispose(); setpiecesHost.dispose(); realMapHost.dispose(); skyWallpaperHost.dispose();
    disposeObject3D(bench); disposeObject3D(busStop); lamps.forEach((l) => disposeObject3D(l.group));
    weatherSys.dispose(); backdrop.dispose(); envTex.dispose(); pmrem.dispose(); renderer.dispose();
    if (!preserveDrawingBuffer) renderer.forceContextLoss();
  };
  return {
    canvas, isSoftwareGl, resize, renderAt, dispose,
    setAdConfig: (cfg) => adsHost.setAdConfig(cfg), getAdSamples: () => latestAdSamples,
    getActiveSponsorInfo: () => adsHost.getActiveLabel(), getContext: () => gl,
  };
}
