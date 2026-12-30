import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { addExhaustTip, buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

function addSportBikeWheel(
  rig: { wheels: THREE.Object3D[]; frontSteerPivots: THREE.Object3D[] },
  parent: THREE.Object3D,
  zPos: number,
  radius: number,
  width: number,
  steerable: boolean,
): void {
  const tireMat = mat('#15181d', 0.9, 0.05);
  const rimMat = mat('#1e293b', 0.25, 0.85);
  const accentMat = mat('#f97316', 0.28, 0.45);
  const rotorMat = mat('#94a3b8', 0.28, 0.9);
  const caliperMat = mat('#ef4444', 0.25, 0.25);

  const pivot = new THREE.Group();
  pivot.position.set(0, radius, zPos);

  // Stationary radial brake caliper
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.08), caliperMat);
  caliper.position.set(width * 0.54, 0.06, zPos < 0 ? 0.16 : -0.16);
  pivot.add(caliper);

  const spinGroup = new THREE.Group();

  // Rounded sport-tire profile using Torus + inner carcass
  const torus = shadow(
    new THREE.Mesh(new THREE.TorusGeometry(radius - width * 0.36, width * 0.36, 12, 24), tireMat),
  );
  torus.rotation.y = Math.PI / 2;
  spinGroup.add(torus);

  const rimR = radius * 0.62;
  const rimLip = new THREE.Mesh(new THREE.TorusGeometry(rimR, 0.032, 8, 22), accentMat);
  rimLip.rotation.y = Math.PI / 2;
  spinGroup.add(rimLip);

  const innerBarrel = new THREE.Mesh(new THREE.TorusGeometry(rimR - 0.025, 0.028, 8, 20), rimMat);
  innerBarrel.rotation.y = Math.PI / 2;
  spinGroup.add(innerBarrel);

  // 5 Y-split alloy spokes
  for (let i = 0; i < 5; i++) {
    const baseA = (i / 5) * Math.PI * 2;
    for (const sgn of [-1, 1]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, rimR * 0.92, 0.028), rimMat);
      const a = baseA + sgn * 0.14;
      sp.position.set(0, Math.cos(a) * (rimR * 0.48), Math.sin(a) * (rimR * 0.48));
      sp.rotation.x = -(a + sgn * 0.1);
      spinGroup.add(sp);
    }
  }

  // Drilled brake discs (dual front, single rear)
  const rotorSides = steerable ? [-1, 1] : [1];
  for (const rs of rotorSides) {
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(rimR * 0.72, rimR * 0.72, 0.018, 20),
      rotorMat,
    );
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = rs * (width * 0.44);
    spinGroup.add(rotor);
  }

  // Hub axle
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, width * 0.96, 12), rimMat);
  hub.rotation.z = Math.PI / 2;
  spinGroup.add(hub);

  pivot.add(spinGroup);
  parent.add(pivot);
  rig.wheels.push(spinGroup);
  if (steerable) rig.frontSteerPivots.push(pivot);
}

const objectPlugin: ObjectPlugin = {
  order: 54,
  id: 'gank_motor',
  name: 'Motor Gank',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#f97316',
  defaultScale: 1.08,
  halfExtents: { x: 0.65, y: 0.92, z: 1.55 },
  mass: 360,
  maxSpeed: 34,
  soundClass: 'sedan',
  tags: ['motor', 'gank', 'geng', 'biker', 'chopper', 'balap', 'tempur'],
  description: 'Motor streetfighter agresif berangka trellis, suspensi USD, knalpot ganda, dan pengendara artikulasi dengan SMG Gank (E).',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel }) {
    const chromeMat = mat('#cbd5e1', 0.16, 0.92);
    const goldForkMat = mat('#d97706', 0.24, 0.85);
    const jacketMat = mat('#18181b', 0.58, 0.22);
    const jeanMat = mat('#1e3a8a', 0.78, 0.06);
    const gloveMat = mat('#111827', 0.72, 0.1);
    const darkGlass = mat('#0a1220', 0.06, 0.42, { transparent: true, opacity: 0.86 });
    const headLightMat = mat('#fffbeb', 0.12, 0.05, {
      emissive: new THREE.Color('#fef08a'),
      emissiveIntensity: 1.5,
    });
    const tailLightMat = mat('#dc2626', 0.18, 0.08, {
      emissive: new THREE.Color('#ef4444'),
      emissiveIntensity: 1.5,
    });

    // Sculpted streetfighter tires with alloy spokes & brake discs
    addSportBikeWheel(rig, root, -1.08, 0.42, 0.22, true);
    addSportBikeWheel(rig, root, 1.05, 0.44, 0.34, false);

    // Cast aluminum swingarm connecting rear wheel to engine frame
    for (const s of [-0.22, 0.22]) {
      const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.82), darkSteel));
      arm.position.set(s, 0.46, 0.64);
      arm.rotation.x = 0.08;
      bodyGroup.add(arm);
    }

    // Engine block + radiator + exposed trellis frame tubes
    const engine = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.4, 0.66), darkSteel));
    engine.position.set(0, 0.56, -0.06);
    bodyGroup.add(engine);
    const radiator = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.28, 0.08), chromeMat));
    radiator.position.set(0, 0.64, -0.52);
    radiator.rotation.x = 0.25;
    bodyGroup.add(radiator);

    for (const s of [-0.24, 0.24]) {
      const tubeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 8), paintMat);
      tubeTop.rotation.x = Math.PI / 2 - 0.18;
      tubeTop.position.set(s, 0.84, -0.18);
      bodyGroup.add(tubeTop);
    }

    // Sculpted beveled streetfighter fuel tank (+shapeX -> -worldZ front)
    const tankProfile: ReadonlyArray<readonly [number, number]> = [
      [-0.2, 0.82],
      [0.12, 0.86],
      [0.64, 0.94],
      [0.54, 1.14],
      [0.16, 1.18],
      [-0.22, 0.96],
    ];
    const tank = shadow(new THREE.Mesh(buildProfileExtrude(tankProfile, 0.54, 0.09, 0.05, 3), paintMat));
    bodyGroup.add(tank);

    // Upswept razor tail cowl
    const tailProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.32, 0.98],
      [-0.78, 0.86],
      [-0.72, 0.98],
      [-1.24, 1.12],
    ];
    const tailCowling = shadow(new THREE.Mesh(buildProfileExtrude(tailProfile, 0.36, 0.06, 0.04, 2), paintMat));
    bodyGroup.add(tailCowling);

    // Contoured leather saddle
    const seat = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.72), jacketMat));
    seat.position.set(0, 0.88, 0.44);
    bodyGroup.add(seat);

    // Upside-down (USD) gold front forks + front fender hugger
    for (const s of [-0.18, 0.18]) {
      const outer = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.56, 10), goldForkMat));
      outer.position.set(s, 0.88, -0.82);
      outer.rotation.x = -0.34;
      bodyGroup.add(outer);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.48, 10), chromeMat);
      inner.position.set(s, 0.56, -0.96);
      inner.rotation.x = -0.34;
      bodyGroup.add(inner);
    }
    const fFender = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.48), paintMat));
    fFender.position.set(0, 0.84, -1.04);
    fFender.rotation.x = 0.2;
    bodyGroup.add(fFender);

    // Aggressive streetfighter headlight cowl & tinted flyscreen
    const cowl = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.38), paintMat));
    cowl.position.set(0, 1.06, -0.86);
    cowl.rotation.x = -0.26;
    bodyGroup.add(cowl);
    const visorShield = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.06), darkGlass);
    visorShield.position.set(0, 1.28, -0.78);
    visorShield.rotation.x = -0.58;
    bodyGroup.add(visorShield);

    // Wide tapered handlebars + grips + bar-end mirrors
    const bar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.96, 10), darkSteel));
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.22, -0.62);
    bodyGroup.add(bar);
    for (const s of [-0.46, 0.46]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.12), darkSteel);
      mirror.position.set(s * 1.1, 1.3, -0.6);
      bodyGroup.add(mirror);
    }

    // Dual swept chrome exhaust mufflers with hollow dark bores
    for (const s of [-0.32, 0.32]) {
      const pipe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 1.08, 12), chromeMat));
      pipe.rotation.x = Math.PI / 2 - 0.18;
      pipe.position.set(s, 0.56, 0.64);
      bodyGroup.add(pipe);
      addExhaustTip(bodyGroup, s, 0.64, 1.14, 0.058, 0.14, darkSteel);
    }

    // Glowing LED projector headlight & sharp taillight strip
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.06), headLightMat);
    headlight.position.set(0, 1.04, -1.07);
    bodyGroup.add(headlight);
    rig.headlightMeshes.push(headlight);

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.06), tailLightMat);
    taillight.position.set(0, 1.08, 1.34);
    bodyGroup.add(taillight);
    rig.taillightMeshes.push(taillight);

    // Articulated sculpted biker rider leaning smoothly into speed position
    const rider = new THREE.Group();
    rider.position.set(0, 0.94, 0.32);

    // Rounded bent thighs & boots hugging tank & pegs
    for (const s of [-0.26, 0.26]) {
      const leg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.32, 6, 10), jeanMat));
      leg.position.set(s, 0.02, -0.18);
      leg.rotation.x = 0.68;
      rider.add(leg);
      const boot = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.26), gloveMat));
      boot.position.set(s * 0.95, -0.24, 0.02);
      rider.add(boot);
    }

    // Broad sculpted leather jacket torso + color racing stripe
    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 8, 12), jacketMat));
    torso.scale.set(1.12, 1, 0.72);
    torso.position.set(0, 0.42, -0.16);
    torso.rotation.x = 0.48;
    rider.add(torso);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.05), paintMat);
    stripe.position.set(0, 0.46, 0.02);
    stripe.rotation.x = 0.48;
    rider.add(stripe);

    // Rounded arms reaching handlebars with gloves
    for (const s of [-0.32, 0.32]) {
      const arm = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 6, 10), jacketMat));
      arm.position.set(s, 0.44, -0.52);
      arm.rotation.x = 1.15;
      arm.rotation.z = s < 0 ? 0.16 : -0.16;
      rider.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), gloveMat);
      hand.position.set(s * 1.18, 0.3, -0.92);
      rider.add(hand);
    }

    // Sleek full-face aerodynamic helmet + tinted visor + spoiler ridge
    const helmet = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), jacketMat));
    helmet.scale.set(0.95, 1.0, 1.12);
    helmet.position.set(0, 0.86, -0.34);
    helmet.rotation.x = 0.24;
    rider.add(helmet);

    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.215, 14, 10, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.32, Math.PI * 0.26),
      mat('#ef4444', 0.12, 0.4, { emissive: new THREE.Color('#dc2626'), emissiveIntensity: 0.75 }),
    );
    visor.rotation.y = Math.PI;
    visor.position.set(0, 0.85, -0.36);
    rider.add(visor);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.42), paintMat);
    crest.position.set(0, 1.08, -0.32);
    crest.rotation.x = 0.24;
    rider.add(crest);

    bodyGroup.add(rider);
  },
};

export default objectPlugin;
