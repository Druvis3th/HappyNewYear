import * as THREE from 'three';

type FireworkStyle = 'willow' | 'doublePeony' | 'chrysanthemum' | 'brocadeStrobe';

interface LaunchRocket {
  x: number;
  y: number;
  z: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  elapsed: number;
  duration: number;
  intensity: number;
  style: FireworkStyle;
  history: Float32Array;
  line: THREE.Line;
  head: THREE.Sprite;
}

interface SparkStrand {
  vx: number;
  vy: number;
  vz: number;
  drag: number;
  gravity: number;
  age: number;
  maxAge: number;
  headColor: THREE.Color;
  tailColor: THREE.Color;
  strobe: boolean;
  strobePhase: number;
  /** Ring history of TRAIL_POINTS 3D positions (newest at index 0) */
  history: Float32Array;
}

interface FireworkBurst {
  strands: SparkStrand[];
  trailGeometry: THREE.BufferGeometry;
  trailMaterial: THREE.LineBasicMaterial;
  trailLines: THREE.LineSegments;
  tipGeometry: THREE.BufferGeometry;
  tipMaterial: THREE.PointsMaterial;
  tipPoints: THREE.Points;
  flashSprite: THREE.Sprite;
  elapsed: number;
  duration: number;
  historyTick: number;
}

const ROCKET_TRAIL_LEN = 12;
const SPARK_TRAIL_LEN = 9; // 8 connected line segments per spark strand!

const STYLES: FireworkStyle[] = [
  'willow',
  'doublePeony',
  'chrysanthemum',
  'brocadeStrobe',
];

function createBloomFlashTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 250, 232, 0.95)');
  g.addColorStop(0.22, 'rgba(255, 214, 138, 0.55)');
  g.addColorStop(0.55, 'rgba(219, 98, 56, 0.16)');
  g.addColorStop(1, 'rgba(219, 98, 56, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-craft Neo-Chinese 3D Fireworks System:
 * - Phase 1: Rising shell rocket with glowing parabolic fuse tail
 * - Phase 2: Warm atmospheric sky bloom flash at apex
 * - Phase 3: Curved multi-segment glowing velocity trails + hot spark tips + strobing glitter
 *            across 4 classical styles (Willow / Double Peony / Chrysanthemum / Brocade Strobe)
 */
export class FireworkSystem {
  private group: THREE.Group;
  private rockets: LaunchRocket[] = [];
  private bursts: FireworkBurst[] = [];
  private spriteTexture: THREE.Texture;
  private flashTexture: THREE.CanvasTexture;
  private styleCursor = 0;
  private maxConcurrent = 6;
  private isMobile: boolean;

  constructor(parent: THREE.Object3D, spriteTexture: THREE.Texture) {
    this.group = new THREE.Group();
    this.group.name = 'neo-chinese-fireworks';
    parent.add(this.group);
    this.spriteTexture = spriteTexture;
    this.flashTexture = createBloomFlashTexture();
    this.isMobile = window.innerWidth < 768;
  }

  /** Compatible hook kept clean */
  setTheme(_palette: string[], _additive: boolean) {
    // Palette is art-directed specifically for Modern Neo-Chinese lacquer & gold pyrotechnics
  }

  /** Launch a rising firework shell that arcs up to (x, y, z) and explodes */
  spawnAt(x: number, y: number, z: number, intensity = 1.0, instant = false) {
    const style = STYLES[this.styleCursor % STYLES.length];
    this.styleCursor++;

    if (instant) {
      this.explode(x, y, z, intensity, style);
      return;
    }

    if (this.rockets.length >= 5) {
      const oldest = this.rockets.shift();
      if (oldest) this.disposeRocket(oldest);
    }

    const startX = x + (Math.random() - 0.5) * 1.1;
    const startY = -2.45;
    const history = new Float32Array(ROCKET_TRAIL_LEN * 3);
    const colors = new Float32Array(ROCKET_TRAIL_LEN * 3);
    for (let i = 0; i < ROCKET_TRAIL_LEN; i++) {
      history[i * 3] = startX;
      history[i * 3 + 1] = startY;
      history[i * 3 + 2] = z;
      const t = 1 - i / (ROCKET_TRAIL_LEN - 1);
      colors[i * 3] = 1.0 * t;
      colors[i * 3 + 1] = (0.86 * t + 0.14) * t;
      colors[i * 3 + 2] = 0.52 * t * t;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(history, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    this.group.add(line);

    const headMat = new THREE.SpriteMaterial({
      map: this.spriteTexture,
      color: new THREE.Color('#fff2cc'),
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const head = new THREE.Sprite(headMat);
    head.position.set(startX, startY, z);
    head.scale.set(0.24, 0.24, 1);
    this.group.add(head);

    this.rockets.push({
      x: startX,
      y: startY,
      z,
      startX,
      startY,
      targetX: x,
      targetY: Math.max(0.65, y),
      targetZ: z,
      elapsed: 0,
      duration: 0.44 + Math.random() * 0.18,
      intensity,
      style,
      history,
      line,
      head,
    });
  }

  spawnRandomBackdrop(intensity = 1.0, instant = false) {
    // Frame fireworks gracefully on the left, right, and upper sky behind the 3D sheep
    const lane = Math.random();
    let x: number;
    if (lane < 0.42) {
      x = -3.8 + Math.random() * 2.1; // Left sky
    } else if (lane < 0.84) {
      x = 1.7 + Math.random() * 2.1; // Right sky
    } else {
      x = (Math.random() - 0.5) * 3.0; // Upper crown
    }
    const y = 1.15 + Math.random() * 1.65;
    const z = -3.4 - Math.random() * 2.4;
    this.spawnAt(x, y, z, intensity, instant);
  }

  private explode(
    x: number,
    y: number,
    z: number,
    intensity: number,
    style: FireworkStyle
  ) {
    if (this.bursts.length >= this.maxConcurrent) {
      const oldest = this.bursts.shift();
      if (oldest) this.disposeBurst(oldest);
    }

    const densityScale = this.isMobile ? 0.65 : 1.0;
    const strandCount = Math.round(
      (style === 'willow' ? 116 : style === 'doublePeony' ? 110 : 96) *
        intensity *
        densityScale
    );

    const strands: SparkStrand[] = [];

    // Classical Neo-Chinese pyrotechnic palettes (liquid gold, amber, vermilion, peach-jade, warm ivory)
    const goldHot = new THREE.Color('#fff4d2');
    const goldWarm = new THREE.Color('#f0be67');
    const amberDeep = new THREE.Color('#d46a38');
    const vermilion = new THREE.Color('#e84f3c');
    const peachBlossom = new THREE.Color('#f7a48c');
    const jadeMist = new THREE.Color('#c7e4cf');

    for (let i = 0; i < strandCount; i++) {
      // Fibonacci-like jittered sphere distribution for symmetrical, un-clumped blossoms!
      const u = 1 - ((i + 0.5) / strandCount) * 2 + (Math.random() - 0.5) * 0.14;
      const clampedU = Math.max(-1, Math.min(1, u));
      const phi = i * 2.39996323 + (Math.random() - 0.5) * 0.25; // Golden angle
      const radial = Math.sqrt(Math.max(0, 1 - clampedU * clampedU));
      const dx = radial * Math.cos(phi);
      const dy = clampedU;
      const dz = radial * Math.sin(phi) * 0.68; // Slightly flattened depth for cinematic framing

      let speed = 2.6 * intensity;
      let drag = 0.22;
      let gravity = 1.25;
      let maxAge = 2.1 + Math.random() * 0.55;
      let headColor = goldHot.clone();
      let tailColor = goldWarm.clone();
      let strobe = false;

      if (style === 'willow') {
        // 打铁花 / 鎏金垂柳: long golden cascading branches drooping slowly
        speed = (1.95 + Math.random() * 1.15) * intensity;
        drag = 0.30;
        gravity = 1.72;
        maxAge = 2.55 + Math.random() * 0.75;
        headColor = goldHot.clone().lerp(goldWarm, Math.random() * 0.35);
        tailColor = amberDeep.clone().lerp(goldWarm, 0.45);
        strobe = i % 3 === 0;
      } else if (style === 'doublePeony') {
        // 重瓣牡丹: inner vermilion-peach core + outer champagne-gold petals
        const isInner = i % 3 === 0;
        speed = (isInner ? 1.55 + Math.random() * 0.35 : 2.95 + Math.random() * 0.55) * intensity;
        drag = isInner ? 0.18 : 0.20;
        gravity = 1.05;
        maxAge = isInner ? 1.75 + Math.random() * 0.35 : 2.15 + Math.random() * 0.45;
        if (isInner) {
          headColor = peachBlossom.clone();
          tailColor = vermilion.clone();
        } else {
          headColor = goldHot.clone();
          tailColor = goldWarm.clone().lerp(vermilion, 0.28);
        }
      } else if (style === 'chrysanthemum') {
        // 金丝菊: crisp high-velocity golden needles with fiery tips
        speed = (2.85 + Math.random() * 0.65) * intensity;
        drag = 0.16;
        gravity = 1.18;
        maxAge = 2.0 + Math.random() * 0.45;
        headColor = new THREE.Color('#fff9e8');
        tailColor = i % 5 === 0 ? vermilion.clone() : goldWarm.clone();
      } else {
        // 锦冠满天星: warm brocade gold & subtle celadon-ivory glitter finale
        speed = (2.35 + Math.random() * 0.85) * intensity;
        drag = 0.24;
        gravity = 1.35;
        maxAge = 2.35 + Math.random() * 0.65;
        headColor = i % 4 === 0 ? jadeMist.clone() : goldHot.clone();
        tailColor = goldWarm.clone();
        strobe = true;
      }

      const history = new Float32Array(SPARK_TRAIL_LEN * 3);
      for (let k = 0; k < SPARK_TRAIL_LEN; k++) {
        history[k * 3] = x;
        history[k * 3 + 1] = y;
        history[k * 3 + 2] = z;
      }

      strands.push({
        vx: dx * speed,
        vy: dy * speed + 0.32,
        vz: dz * speed,
        drag,
        gravity,
        age: 0,
        maxAge,
        headColor,
        tailColor,
        strobe,
        strobePhase: Math.random() * Math.PI * 2,
        history,
      });
    }

    // Build LineSegments geometry: each strand has (SPARK_TRAIL_LEN - 1) connected segments = 2 vertices each
    const segsPerStrand = SPARK_TRAIL_LEN - 1;
    const totalTrailVerts = strandCount * segsPerStrand * 2;
    const trailPositions = new Float32Array(totalTrailVerts * 3);
    const trailColors = new Float32Array(totalTrailVerts * 3);

    const trailGeometry = new THREE.BufferGeometry();
    trailGeometry.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeometry.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));

    const trailMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailLines = new THREE.LineSegments(trailGeometry, trailMaterial);
    this.group.add(trailLines);

    // Build hot luminous spark tip Points
    const tipPositions = new Float32Array(strandCount * 3);
    const tipColors = new Float32Array(strandCount * 3);
    const tipGeometry = new THREE.BufferGeometry();
    tipGeometry.setAttribute('position', new THREE.BufferAttribute(tipPositions, 3));
    tipGeometry.setAttribute('color', new THREE.BufferAttribute(tipColors, 3));

    const tipMaterial = new THREE.PointsMaterial({
      size: style === 'willow' ? 0.16 : 0.19,
      map: this.spriteTexture,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tipPoints = new THREE.Points(tipGeometry, tipMaterial);
    this.group.add(tipPoints);

    // Warm atmospheric apex sky-flash halo
    const flashMat = new THREE.SpriteMaterial({
      map: this.flashTexture,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flashSprite = new THREE.Sprite(flashMat);
    flashSprite.position.set(x, y, z);
    flashSprite.scale.set(2.4 * intensity, 2.4 * intensity, 1);
    this.group.add(flashSprite);

    this.bursts.push({
      strands,
      trailGeometry,
      trailMaterial,
      trailLines,
      tipGeometry,
      tipMaterial,
      tipPoints,
      flashSprite,
      elapsed: 0,
      duration: style === 'willow' ? 3.35 : 2.75,
      historyTick: 0,
    });
  }

  update(dt: number) {
    const clampedDt = Math.min(dt, 0.045);

    // 1. Update rising launch rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.elapsed += clampedDt;
      const t = Math.min(1, r.elapsed / r.duration);
      // Fast launch decelerating smoothly into apex
      const ease = 1 - Math.pow(1 - t, 2.4);

      const curX = r.startX + (r.targetX - r.startX) * ease + Math.sin(t * Math.PI) * 0.14;
      const curY = r.startY + (r.targetY - r.startY) * ease;
      const curZ = r.targetZ;

      // Shift rocket tail history back by 1 slot
      for (let k = ROCKET_TRAIL_LEN - 1; k > 0; k--) {
        r.history[k * 3] = r.history[(k - 1) * 3];
        r.history[k * 3 + 1] = r.history[(k - 1) * 3 + 1];
        r.history[k * 3 + 2] = r.history[(k - 1) * 3 + 2];
      }
      r.history[0] = curX;
      r.history[1] = curY;
      r.history[2] = curZ;

      (r.line.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      r.head.position.set(curX, curY, curZ);

      if (t >= 1) {
        this.explode(r.targetX, r.targetY, r.targetZ, r.intensity, r.style);
        this.disposeRocket(r);
        this.rockets.splice(i, 1);
      }
    }

    // 2. Update active firework bursts with curved ribbon trails + glowing tips
    const segsPerStrand = SPARK_TRAIL_LEN - 1;
    const tmpCol = new THREE.Color();

    for (let b = this.bursts.length - 1; b >= 0; b--) {
      const burst = this.bursts[b];
      burst.elapsed += clampedDt;
      burst.historyTick += clampedDt;

      if (burst.elapsed >= burst.duration) {
        this.disposeBurst(burst);
        this.bursts.splice(b, 1);
        continue;
      }

      // Soft atmospheric apex flash fades swiftly over first 0.28s
      const flashLife = Math.min(1, burst.elapsed / 0.28);
      const flashMat = burst.flashSprite.material as THREE.SpriteMaterial;
      flashMat.opacity = Math.max(0, (1 - flashLife) * (1 - flashLife) * 0.85);
      const fScale = 1.6 + flashLife * 2.2;
      burst.flashSprite.scale.set(fScale, fScale, 1);

      // Push a new history sample ~36 times/sec so trails stay long, silky, and frame-rate independent
      const shouldPushHistory = burst.historyTick >= 0.026;
      if (shouldPushHistory) {
        burst.historyTick = 0;
      }

      const trailPos = (burst.trailGeometry.getAttribute('position') as THREE.BufferAttribute)
        .array as Float32Array;
      const trailCol = (burst.trailGeometry.getAttribute('color') as THREE.BufferAttribute)
        .array as Float32Array;
      const tipPos = (burst.tipGeometry.getAttribute('position') as THREE.BufferAttribute)
        .array as Float32Array;
      const tipCol = (burst.tipGeometry.getAttribute('color') as THREE.BufferAttribute)
        .array as Float32Array;

      for (let i = 0; i < burst.strands.length; i++) {
        const s = burst.strands[i];
        s.age += clampedDt;
        const life = Math.min(1, s.age / s.maxAge);

        const damping = Math.pow(s.drag, clampedDt);
        s.vx *= damping;
        s.vy = s.vy * damping - s.gravity * clampedDt;
        s.vz *= damping;

        const nx = s.history[0] + s.vx * clampedDt;
        const ny = s.history[1] + s.vy * clampedDt;
        const nz = s.history[2] + s.vz * clampedDt;

        if (shouldPushHistory) {
          for (let k = SPARK_TRAIL_LEN - 1; k > 0; k--) {
            s.history[k * 3] = s.history[(k - 1) * 3];
            s.history[k * 3 + 1] = s.history[(k - 1) * 3 + 1];
            s.history[k * 3 + 2] = s.history[(k - 1) * 3 + 2];
          }
        }
        s.history[0] = nx;
        s.history[1] = ny;
        s.history[2] = nz;

        // Smooth fade + final-phase stroboscopic glitter (满天星闪耀)
        const baseFade = Math.max(0, 1 - Math.pow(life, 1.85));
        let tipIntensity = baseFade;
        if (s.strobe && life > 0.45) {
          const crackle = Math.sin(burst.elapsed * 38 + s.strobePhase);
          tipIntensity = crackle > 0.15 ? baseFade * 1.45 : baseFade * 0.22;
        }

        // Color cools gradually from white-gold head toward warm amber/vermilion tail
        tmpCol.copy(s.headColor).lerp(s.tailColor, Math.min(1, life * 1.15));

        tipPos[i * 3] = nx;
        tipPos[i * 3 + 1] = ny;
        tipPos[i * 3 + 2] = nz;
        tipCol[i * 3] = tmpCol.r * tipIntensity;
        tipCol[i * 3 + 1] = tmpCol.g * tipIntensity;
        tipCol[i * 3 + 2] = tmpCol.b * tipIntensity;

        // Populate connected ribbon segments along the spark's curved history
        const baseVert = i * segsPerStrand * 2;
        for (let seg = 0; seg < segsPerStrand; seg++) {
          const v0 = (baseVert + seg * 2) * 3;
          const v1 = v0 + 3;

          trailPos[v0] = s.history[seg * 3];
          trailPos[v0 + 1] = s.history[seg * 3 + 1];
          trailPos[v0 + 2] = s.history[seg * 3 + 2];

          trailPos[v1] = s.history[(seg + 1) * 3];
          trailPos[v1 + 1] = s.history[(seg + 1) * 3 + 1];
          trailPos[v1 + 2] = s.history[(seg + 1) * 3 + 2];

          const f0 = Math.pow(1 - seg / segsPerStrand, 1.5) * baseFade;
          const f1 = Math.pow(1 - (seg + 1) / segsPerStrand, 1.5) * baseFade;

          trailCol[v0] = tmpCol.r * f0;
          trailCol[v0 + 1] = tmpCol.g * f0;
          trailCol[v0 + 2] = tmpCol.b * f0;

          trailCol[v1] = s.tailColor.r * f1 * 0.88;
          trailCol[v1 + 1] = s.tailColor.g * f1 * 0.88;
          trailCol[v1 + 2] = s.tailColor.b * f1 * 0.88;
        }
      }

      (burst.trailGeometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      (burst.trailGeometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
      (burst.tipGeometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      (burst.tipGeometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  private disposeRocket(r: LaunchRocket) {
    this.group.remove(r.line);
    this.group.remove(r.head);
    r.line.geometry.dispose();
    (r.line.material as THREE.Material).dispose();
    (r.head.material as THREE.Material).dispose();
  }

  private disposeBurst(b: FireworkBurst) {
    this.group.remove(b.trailLines);
    this.group.remove(b.tipPoints);
    this.group.remove(b.flashSprite);
    b.trailGeometry.dispose();
    b.trailMaterial.dispose();
    b.tipGeometry.dispose();
    b.tipMaterial.dispose();
    (b.flashSprite.material as THREE.Material).dispose();
  }

  dispose() {
    for (const r of this.rockets) this.disposeRocket(r);
    for (const b of this.bursts) this.disposeBurst(b);
    this.rockets = [];
    this.bursts = [];
    this.flashTexture.dispose();
    this.group.parent?.remove(this.group);
  }
}
