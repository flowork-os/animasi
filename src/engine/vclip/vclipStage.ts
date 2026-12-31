import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { VClipActiveFrameState, VClipColorGrade, VClipMapId, VClipProjectConfig } from '../../sim/vclip/index.ts';
import { getColorGradeSpec } from '../../sim/vclip/index.ts';
import { applyVClipCharacterPose } from './characterPose.ts';
import { createVClipCharacterRig } from './characterRig.ts';
import { createVClipWeatherSystem, updateVClipCamera } from './mvAtmosphere.ts';
import { createVClipBackdrop } from './mvBackdrop.ts';
import { createBusStopShelter, createCruisingCar, createParkBench, createStreetLamp } from './mvProps.ts';

export interface VClipStageHandle {
  canvas: HTMLCanvasElement;
  isSoftwareGl: boolean;
  resize: (width: number, height: number, dpr?: number) => void;
  renderAt: (config: VClipProjectConfig, frame: VClipActiveFrameState) => void;
  getContext: () => WebGLRenderingContext | WebGL2RenderingContext;
  dispose: () => void;
}

export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const info = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(info);
  } catch {
    return false;
  }
}

/**
 * Self-contained Three.js MV stage used identically for live studio preview and offline MP4 export.
 */
export function createVClipStage(
  canvas: HTMLCanvasElement,
  initialWidth: number,
  initialHeight: number,
  preserveDrawingBuffer = false,
): VClipStageHandle {
  const isUltraRes = Math.max(initialWidth, initialHeight) > 2560;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isUltraRes,
    powerPreference: 'high-performance',
    preserveDrawingBuffer,
  });
  const gl = renderer.getContext();
  const isSoftwareGl = detectSoftwareWebGL(gl);
  if (isSoftwareGl) {
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
  } else {
    renderer.shadowMap.enabled = !isUltraRes;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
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

  const camera = new THREE.PerspectiveCamera(42, initialWidth / Math.max(1, initialHeight), 0.1, 160);

  // Three-point + hemisphere cinema lighting
  const hemiLight = new THREE.HemisphereLight('#7fa4cf', '#252936', 0.78);
  const keyLight = new THREE.DirectionalLight('#ffd7a8', 1.8);
  keyLight.position.set(7, 11, 8);
  if (!isSoftwareGl && !isUltraRes) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    const d = 10;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
  }
  const rimLight = new THREE.DirectionalLight('#7cc4ff', 1.35);
  rimLight.position.set(-7, 5.5, -8);
  scene.add(hemiLight, keyLight, rimLight);

  const backdrop = createVClipBackdrop();
  scene.add(backdrop.group);

  // Props along the promenade sidewalk (raised curb starts at x=0.12)
  const bench = createParkBench();
  bench.position.set(1.25, 0.08, -0.35);
  bench.rotation.y = -Math.PI * 0.5;
  scene.add(bench);

  const busStop = createBusStopShelter();
  busStop.position.set(2.9, 0.08, -4.6);
  busStop.rotation.y = -Math.PI * 0.5;
  scene.add(busStop);

  const lamps = [-12, -1.85, 8, 18].map((bz, idx) => {
    const l = createStreetLamp(!isSoftwareGl && idx === 1, bz);
    l.group.position.set(2.05, 0.08, bz);
    scene.add(l.group);
    return l;
  });

  const car = createCruisingCar('#374151');
  car.group.position.set(-2.35, 0, 0);
  scene.add(car.group);

  const girlRig = createVClipCharacterRig('girl', {
    hairColor: '#251a1c',
    outfitColor: '#c9a68b',
    accentColor: '#3f2e30',
    skinColor: '#e8c4aa',
  });
  const boyRig = createVClipCharacterRig('boy', {
    hairColor: '#1b1d24',
    outfitColor: '#2d3748',
    accentColor: '#cbd5e1',
    skinColor: '#dfb597',
  });
  scene.add(girlRig.root, boyRig.root);

  const weatherSys = createVClipWeatherSystem(isSoftwareGl);
  scene.add(weatherSys.group);

  let appliedMap: VClipMapId | null = null;
  let appliedGrade: VClipColorGrade | null = null;

  const resize = (width: number, height: number, dpr = 1) => {
    const safeW = Math.max(2, Math.round(width));
    const safeH = Math.max(2, Math.round(height));
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(2, dpr));
    renderer.setSize(safeW, safeH, false);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
  };

  const renderAt = (config: VClipProjectConfig, frame: VClipActiveFrameState) => {
    const seg = frame.segment;
    if (appliedMap !== seg.mapId || appliedGrade !== seg.colorGrade) {
      appliedMap = seg.mapId;
      appliedGrade = seg.colorGrade;
      const g = getColorGradeSpec(seg.colorGrade);
      backdrop.applyMap(seg.mapId, seg.colorGrade);
      fog.color.set(g.fogHex);
      fog.density = g.isNight ? 0.025 : 0.017;
      keyLight.color.set(g.keyHex);
      keyLight.intensity = g.keyIntensity;
      hemiLight.color.set(g.hemiSkyHex);
      hemiLight.groundColor.set(g.hemiGroundHex);
      hemiLight.intensity = g.hemiIntensity;
      rimLight.color.set(g.rimHex);
      rimLight.intensity = g.rimIntensity;
      renderer.toneMappingExposure = g.exposure;
    }

    girlRig.updateStyle(config.girlStyle);
    boyRig.updateStyle(config.boyStyle);
    car.bodyMat.color.set(config.carColor);

    const action = seg.action;
    const isCar = action === 'drive_cruise' || action === 'car_window_view';
    const isSit = action === 'sit_bench' || action === 'sit_think';
    const isMove = action === 'walk_normal' || action === 'walk_sad' || action === 'run_dramatic' || action === 'duo_walk';
    const moveSpeed = action === 'run_dramatic' ? 3.8 : action === 'walk_sad' ? 0.95 : 1.55;
    const scrollZ = isCar ? frame.timeSec * 8.2 : isMove ? frame.timeSec * moveSpeed : 0;

    backdrop.updateScroll(scrollZ, frame.timeSec, frame.beatPulse01);
    for (const l of lamps) {
      const zWrap = (((l.baseZ - scrollZ) + 20) % 40 + 40) % 40 - 20;
      l.group.position.z = zWrap;
      l.bulbMat.emissiveIntensity = 1.9 + frame.beatPulse01 * 1.4;
      if (l.light) l.light.intensity = 16 + frame.beatPulse01 * 12;
    }

    bench.visible = !isCar;
    busStop.visible = !isCar;
    if (isCar) {
      car.group.visible = true;
      car.group.position.set(-2.35, 0, 0);
      car.wheels.forEach((w) => {
        w.rotation.x = frame.timeSec * 12.5;
      });
      bench.position.z = -12;
    } else {
      car.group.visible = false;
      bench.position.set(1.25, 0.08, -0.35);
      busStop.position.set(2.9, 0.08, -4.6);
    }

    // Place characters cleanly in either car cabin or promenade stage
    const attach = (rig: THREE.Group, parent: THREE.Object3D) => {
      if (rig.parent !== parent) parent.add(rig);
    };

    const showGirl = config.cast === 'girl' || config.cast === 'duo';
    const showBoy = config.cast === 'boy' || config.cast === 'duo';
    girlRig.root.visible = showGirl;
    boyRig.root.visible = showBoy;

    if (isCar) {
      if (config.cast === 'girl') {
        attach(girlRig.root, car.seatAnchor);
        girlRig.root.position.set(0, 0, 0);
        girlRig.root.rotation.set(0, 0, 0);
      } else if (config.cast === 'boy') {
        attach(boyRig.root, car.seatAnchor);
        boyRig.root.position.set(0, 0, 0);
        boyRig.root.rotation.set(0, 0, 0);
      } else {
        attach(boyRig.root, car.seatAnchor);
        attach(girlRig.root, car.passengerAnchor);
        boyRig.root.position.set(0, 0, 0);
        boyRig.root.rotation.set(0, 0, 0);
        girlRig.root.position.set(0, 0, 0);
        girlRig.root.rotation.set(0, 0, 0);
      }
      applyVClipCharacterPose(girlRig, action, frame.timeSec, frame.beatPulse01, 0);
      applyVClipCharacterPose(boyRig, action, frame.timeSec, frame.beatPulse01, 0.4);
    } else {
      attach(girlRig.root, scene);
      attach(boyRig.root, scene);
      if (isSit) {
        if (config.cast === 'duo') {
          girlRig.root.position.set(1.15, 0.08, 0.08);
          boyRig.root.position.set(1.15, 0.08, -0.78);
        } else {
          girlRig.root.position.set(1.15, 0.08, -0.35);
          boyRig.root.position.set(1.15, 0.08, -0.35);
        }
        girlRig.root.rotation.set(0, -Math.PI * 0.5, 0);
        boyRig.root.rotation.set(0, -Math.PI * 0.5, 0);
      } else if (config.cast === 'duo') {
        const sep = action === 'duo_apart' ? 1.15 : 0.48;
        girlRig.root.position.set(1.05, 0.08, sep * 0.52);
        boyRig.root.position.set(1.05, 0.08, -sep * 0.52);
        girlRig.root.rotation.set(0, action === 'duo_apart' ? 0.35 : -Math.PI * 0.25, 0);
        boyRig.root.rotation.set(0, action === 'duo_apart' ? -Math.PI + 0.35 : -Math.PI * 0.25, 0);
      } else {
        girlRig.root.position.set(1.05, 0.08, -0.2);
        boyRig.root.position.set(1.05, 0.08, -0.2);
        girlRig.root.rotation.set(0, -Math.PI * 0.32, 0);
        boyRig.root.rotation.set(0, -Math.PI * 0.32, 0);
      }
      applyVClipCharacterPose(girlRig, action, frame.timeSec, frame.beatPulse01, 0);
      applyVClipCharacterPose(boyRig, action, frame.timeSec, frame.beatPulse01, 1.35);
    }

    weatherSys.update(seg.weather, frame.timeSec);
    const isPortrait = canvas.height > canvas.width;
    updateVClipCamera(camera, seg.camera, action, frame.segmentProgress01, frame.timeSec, frame.beatPulse01, isPortrait);
    renderer.render(scene, camera);
  };

  const dispose = () => {
    girlRig.dispose();
    boyRig.dispose();
    weatherSys.dispose();
    backdrop.dispose();
    envTex.dispose();
    pmrem.dispose();
    renderer.dispose();
    if (!preserveDrawingBuffer) {
      renderer.forceContextLoss();
    }
  };

  return {
    canvas,
    isSoftwareGl,
    resize,
    renderAt,
    getContext: () => gl,
    dispose,
  };
}
