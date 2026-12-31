import * as THREE from 'three';

interface FxParticle {
  mesh: THREE.Sprite | THREE.Mesh;
  kind: 'fire' | 'smoke' | 'spark' | 'wheel';
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

function makeSoftCircleTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const cx = c.getContext('2d');
  if (cx) {
    const g = cx.createRadialGradient(32, 32, 2, 32, 32, 30);
    for (const [at, color] of stops) g.addColorStop(at, color);
    cx.fillStyle = g;
    cx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Lightweight procedural particle & detached-wheel pool for realistic crash races
 * (fire tongues, billowing black smoke, bright sparks, bouncing rubber wheels).
 */
export function createCrashRaceFxPool(parent: THREE.Group) {
  const fxGroup = new THREE.Group();
  parent.add(fxGroup);

  const fireTex = makeSoftCircleTexture([
    [0, 'rgba(255,250,180,1)'],
    [0.35, 'rgba(255,138,20,0.92)'],
    [0.72, 'rgba(220,38,38,0.5)'],
    [1, 'rgba(120,0,0,0)'],
  ]);
  const smokeTex = makeSoftCircleTexture([
    [0, 'rgba(30,30,35,0.88)'],
    [0.55, 'rgba(55,55,62,0.55)'],
    [1, 'rgba(20,20,25,0)'],
  ]);
  const sparkTex = makeSoftCircleTexture([
    [0, 'rgba(255,255,220,1)'],
    [0.5, 'rgba(255,180,50,0.85)'],
    [1, 'rgba(255,100,0,0)'],
  ]);
  const wheelGeo = new THREE.TorusGeometry(0.42, 0.2, 8, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9, metalness: 0.15 });

  const particles: FxParticle[] = [];
  const MAX_PARTICLES = 180;

  const pushParticle = (p: FxParticle) => {
    if (particles.length >= MAX_PARTICLES) {
      const oldest = particles.shift()!;
      fxGroup.remove(oldest.mesh);
      if (oldest.kind !== 'wheel') (oldest.mesh.material as THREE.Material).dispose();
    }
    fxGroup.add(p.mesh);
    particles.push(p);
  };

  function emitFire(x: number, y: number, z: number, intensity: number): void {
    const mat = new THREE.SpriteMaterial({
      map: fireTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x + (Math.random() - 0.5) * 1.4, y + 1.0, z + (Math.random() - 0.5) * 1.4);
    const s = 1.6 + intensity * 2.2 + Math.random() * 0.8;
    sp.scale.setScalar(s);
    pushParticle({
      mesh: sp, kind: 'fire',
      vx: (Math.random() - 0.5) * 1.8, vy: 3.5 + Math.random() * 3.8, vz: (Math.random() - 0.5) * 1.8,
      life: 0, maxLife: 0.55 + Math.random() * 0.35, baseScale: s,
    });
  }

  function emitSmoke(x: number, y: number, z: number, heavy: boolean): void {
    const mat = new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x + (Math.random() - 0.5) * 1.2, y + 1.4, z + (Math.random() - 0.5) * 1.2);
    const s = heavy ? 2.4 + Math.random() * 1.4 : 1.4 + Math.random() * 0.8;
    sp.scale.setScalar(s);
    pushParticle({
      mesh: sp, kind: 'smoke',
      vx: (Math.random() - 0.5) * 1.4, vy: 2.2 + Math.random() * 2.4, vz: (Math.random() - 0.5) * 1.4,
      life: 0, maxLife: heavy ? 1.85 : 1.15, baseScale: s,
    });
  }

  function emitBurst(x: number, y: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: sparkTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(x, y + 0.8, z);
      const s = 0.7 + Math.random() * 0.7;
      sp.scale.setScalar(s);
      const ang = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 14;
      pushParticle({
        mesh: sp, kind: 'spark',
        vx: Math.cos(ang) * spd, vy: 4 + Math.random() * 9, vz: Math.sin(ang) * spd,
        life: 0, maxLife: 0.45 + Math.random() * 0.35, baseScale: s,
      });
    }
  }

  function emitDetachedWheel(x: number, y: number, z: number): void {
    const m = new THREE.Mesh(wheelGeo, wheelMat);
    m.position.set(x, y + 0.7, z);
    const side = Math.random() < 0.5 ? -1 : 1;
    pushParticle({
      mesh: m, kind: 'wheel',
      vx: side * (5 + Math.random() * 6), vy: 7 + Math.random() * 5, vz: 6 + Math.random() * 8,
      life: 0, maxLife: 4.5, baseScale: 1,
    });
  }

  function step(dt: number, groundAt: (x: number, z: number) => number): void {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        fxGroup.remove(p.mesh);
        if (p.kind !== 'wheel') (p.mesh.material as THREE.Material).dispose();
        particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.kind === 'fire') {
        const s = p.baseScale * (1 - t * 0.55);
        p.mesh.scale.setScalar(s);
        (p.mesh.material as THREE.SpriteMaterial).opacity = 1 - t;
      } else if (p.kind === 'smoke') {
        p.mesh.scale.setScalar(p.baseScale * (1 + t * 1.45));
        (p.mesh.material as THREE.SpriteMaterial).opacity = (1 - t) * 0.78;
      } else if (p.kind === 'spark') {
        p.vy -= 22 * dt;
        (p.mesh.material as THREE.SpriteMaterial).opacity = 1 - t;
      } else if (p.kind === 'wheel') {
        p.vy -= 26 * dt;
        p.mesh.rotation.x += dt * 11;
        p.mesh.rotation.z += dt * 5;
        const gy = groundAt(p.mesh.position.x, p.mesh.position.z) + 0.45;
        if (p.mesh.position.y < gy) {
          p.mesh.position.y = gy;
          p.vy = Math.abs(p.vy) * 0.48;
          p.vx *= 0.78;
          p.vz *= 0.85;
        }
      }
    }
  }

  function clear(): void {
    while (particles.length > 0) {
      const p = particles.pop()!;
      fxGroup.remove(p.mesh);
      if (p.kind !== 'wheel') (p.mesh.material as THREE.Material).dispose();
    }
  }

  function dispose(): void {
    clear();
    fireTex.dispose();
    smokeTex.dispose();
    sparkTex.dispose();
    wheelGeo.dispose();
    wheelMat.dispose();
    parent.remove(fxGroup);
  }

  return { emitFire, emitSmoke, emitBurst, emitDetachedWheel, step, clear, dispose };
}
