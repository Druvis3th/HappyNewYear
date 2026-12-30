export type SheepPart = 'wool' | 'head' | 'horn' | 'leg';

export interface SheepParticle {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  part: SheepPart;
  size: number;
  phase: number;
  shade: number; // 0..1 for subtle gradient tinting
}

export interface BlessingAnchor {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
}

export interface SheepCloudData {
  particles: SheepParticle[];
  anchors: BlessingAnchor[];
}

interface SphereLobe {
  cx: number;
  cy: number;
  cz: number;
  rx: number;
  ry: number;
  rz: number;
}

// Deterministic PRNG so the sculpted sheep looks identical across reloads & themes
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sculpted billowing wool cloud lobes forming the iconic fluffy sheep torso
const WOOL_LOBES: SphereLobe[] = [
  // Core torso volume
  { cx: -0.18, cy: 0.28, cz: 0.0, rx: 1.05, ry: 0.72, rz: 0.76 },
  // High arched dorsal fleece
  { cx: -0.32, cy: 0.62, cz: 0.0, rx: 0.72, ry: 0.54, rz: 0.62 },
  { cx: 0.35, cy: 0.58, cz: 0.0, rx: 0.62, ry: 0.54, rz: 0.58 },
  // Prominent fluffy chest ruff
  { cx: 0.84, cy: 0.36, cz: 0.0, rx: 0.58, ry: 0.56, rz: 0.58 },
  { cx: 0.62, cy: 0.14, cz: 0.0, rx: 0.54, ry: 0.46, rz: 0.56 },
  // Side wool billows (left & right symmetry)
  { cx: 0.42, cy: 0.40, cz: 0.44, rx: 0.52, ry: 0.48, rz: 0.44 },
  { cx: 0.42, cy: 0.40, cz: -0.44, rx: 0.52, ry: 0.48, rz: 0.44 },
  { cx: -0.18, cy: 0.34, cz: 0.54, rx: 0.58, ry: 0.50, rz: 0.44 },
  { cx: -0.18, cy: 0.34, cz: -0.54, rx: 0.58, ry: 0.50, rz: 0.44 },
  { cx: -0.78, cy: 0.38, cz: 0.42, rx: 0.54, ry: 0.50, rz: 0.44 },
  { cx: -0.78, cy: 0.38, cz: -0.42, rx: 0.54, ry: 0.50, rz: 0.44 },
  // Rounded rump & tail transition
  { cx: -1.08, cy: 0.34, cz: 0.0, rx: 0.58, ry: 0.56, rz: 0.56 },
  // Soft belly wool
  { cx: -0.15, cy: -0.10, cz: 0.20, rx: 0.66, ry: 0.36, rz: 0.44 },
  { cx: -0.15, cy: -0.10, cz: -0.20, rx: 0.66, ry: 0.36, rz: 0.44 },
  // Cute bob tail
  { cx: -1.62, cy: 0.26, cz: 0.0, rx: 0.26, ry: 0.24, rz: 0.22 },
  { cx: -1.72, cy: 0.14, cz: 0.0, rx: 0.20, ry: 0.20, rz: 0.18 },
  // Fluffy crown wool tuft on top of head
  { cx: 1.44, cy: 1.38, cz: 0.0, rx: 0.30, ry: 0.22, rz: 0.26 },
  // Neck wool collar
  { cx: 1.12, cy: 0.72, cz: 0.0, rx: 0.38, ry: 0.40, rz: 0.36 },
];

function isInsideOtherLobe(
  x: number,
  y: number,
  z: number,
  skipIdx: number,
  lobes: SphereLobe[]
): boolean {
  for (let i = 0; i < lobes.length; i++) {
    if (i === skipIdx) continue;
    const l = lobes[i];
    const dx = (x - l.cx) / l.rx;
    const dy = (y - l.cy) / l.ry;
    const dz = (z - l.cz) / l.rz;
    // Slight margin (0.94) keeps clean seam overlap while culling interior clutter
    if (dx * dx + dy * dy + dz * dz < 0.90) {
      return true;
    }
  }
  return false;
}

function sampleSphereSurface(rand: () => number): [number, number, number] {
  const u = rand() * 2 - 1;
  const theta = rand() * Math.PI * 2;
  const s = Math.sqrt(Math.max(0, 1 - u * u));
  return [s * Math.cos(theta), u, s * Math.sin(theta)];
}

function sampleTaperedTube(
  p0: [number, number, number],
  p1: [number, number, number],
  r0: number,
  r1: number,
  count: number,
  part: SheepPart,
  rand: () => number,
  out: SheepParticle[],
  sizeMin: number,
  sizeMax: number
) {
  const vx = p1[0] - p0[0];
  const vy = p1[1] - p0[1];
  const vz = p1[2] - p0[2];
  const len = Math.hypot(vx, vy, vz) || 1;
  const tx = vx / len;
  const ty = vy / len;
  const tz = vz / len;

  // Orthonormal basis perpendicular to tube axis
  let ux = 0, uy = 0, uz = 1;
  if (Math.abs(tz) > 0.9) {
    ux = 1; uy = 0; uz = 0;
  }
  // b1 = normalize(t x u)
  let b1x = ty * uz - tz * uy;
  let b1y = tz * ux - tx * uz;
  let b1z = tx * uy - ty * ux;
  const b1Len = Math.hypot(b1x, b1y, b1z) || 1;
  b1x /= b1Len; b1y /= b1Len; b1z /= b1Len;

  // b2 = t x b1
  const b2x = ty * b1z - tz * b1y;
  const b2y = tz * b1x - tx * b1z;
  const b2z = tx * b1y - ty * b1x;

  for (let i = 0; i < count; i++) {
    const t = rand();
    const angle = rand() * Math.PI * 2;
    const rad = (r0 + (r1 - r0) * t) * (0.94 + rand() * 0.12);
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const nx = b1x * ca + b2x * sa;
    const ny = b1y * ca + b2y * sa;
    const nz = b1z * ca + b2z * sa;

    const x = p0[0] + vx * t + nx * rad;
    const y = p0[1] + vy * t + ny * rad;
    const z = p0[2] + vz * t + nz * rad;

    out.push({
      x,
      y,
      z,
      nx,
      ny,
      nz,
      part,
      size: sizeMin + rand() * (sizeMax - sizeMin),
      phase: rand() * Math.PI * 2,
      shade: 0.35 + t * 0.55,
    });
  }
}

export function generateSheepCloud(isMobile: boolean): SheepCloudData {
  const rand = mulberry32(20270101);
  const particles: SheepParticle[] = [];
  const woolSurfaceCandidates: BlessingAnchor[] = [];

  const scale = isMobile ? 0.62 : 1.0;

  // 1. Billowing wool torso shell (outer SDF union surface)
  const targetWool = Math.round(1180 * scale);
  let attempts = 0;
  while (particles.length < targetWool && attempts < targetWool * 14) {
    attempts++;
    const lobeIdx = Math.floor(rand() * WOOL_LOBES.length);
    const l = WOOL_LOBES[lobeIdx];
    const [sx, sy, sz] = sampleSphereSurface(rand);
    const jitter = 0.94 + rand() * 0.12;
    const x = l.cx + sx * l.rx * jitter;
    const y = l.cy + sy * l.ry * jitter;
    const z = l.cz + sz * l.rz * jitter;

    if (isInsideOtherLobe(x, y, z, lobeIdx, WOOL_LOBES)) continue;

    // Approximate outward normal from lobe center
    const nx = sx / l.rx;
    const ny = sy / l.ry;
    const nz = sz / l.rz;
    const nLen = Math.hypot(nx, ny, nz) || 1;

    const shade = Math.min(1, Math.max(0, (y + 0.55) / 1.8));
    particles.push({
      x,
      y,
      z,
      nx: nx / nLen,
      ny: ny / nLen,
      nz: nz / nLen,
      part: 'wool',
      size: 0.9 + rand() * 1.15,
      phase: rand() * Math.PI * 2,
      shade,
    });

    // Collect good torso wool surface points as potential blessing word anchors
    if (lobeIdx < 14 && y > -0.18 && x > -1.45 && x < 1.25) {
      woolSurfaceCandidates.push({
        x,
        y,
        z,
        nx: nx / nLen,
        ny: ny / nLen,
        nz: nz / nLen,
      });
    }
  }

  // 2. Sculpted neck & tapered sheep head/muzzle
  const neckCount = Math.round(120 * scale);
  sampleTaperedTube(
    [0.98, 0.48, 0],
    [1.42, 1.06, 0],
    0.34,
    0.26,
    neckCount,
    'head',
    rand,
    particles,
    0.85,
    1.5
  );

  // Cranium + tapered muzzle pointing forward-down gently
  const headCount = Math.round(220 * scale);
  for (let i = 0; i < headCount; i++) {
    const t = rand(); // 0 = back of skull, 1 = nose tip
    const angle = rand() * Math.PI * 2;
    // Slight graceful downward curve along the bridge of the nose
    const cx = 1.38 + t * 0.78;
    const cy = 1.18 - Math.pow(t, 1.35) * 0.34;
    const cz = 0;

    // Profile radius: fuller cranium, sleeker snout
    const profile = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const ry = 0.08 + profile * 0.24;
    const rz = 0.065 + profile * 0.21;

    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const x = cx + (rand() - 0.5) * 0.03;
    const y = cy + ca * ry;
    const z = cz + sa * rz;

    particles.push({
      x,
      y,
      z,
      nx: 0.4,
      ny: ca,
      nz: sa,
      part: 'head',
      size: 0.8 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
      shade: 0.5 + (1 - t) * 0.4,
    });
  }

  // Soft drooping leaf ears on both sides
  const earCount = Math.round(52 * scale);
  for (const side of [-1, 1]) {
    sampleTaperedTube(
      [1.36, 1.12, side * 0.22],
      [1.14, 0.96, side * 0.52],
      0.085,
      0.03,
      earCount,
      'head',
      rand,
      particles,
      0.75,
      1.25
    );
  }

  // 3. Iconic Curled Ram/Sheep Horns (Sweeping spiral — unmistakable sheep silhouette!)
  const hornCountPerSide = Math.round(165 * scale);
  for (const side of [-1, 1]) {
    for (let i = 0; i < hornCountPerSide; i++) {
      const t = i / hornCountPerSide;
      // Parametric C-spiral curling up -> back -> outward -> down -> forward
      const phi = -0.35 + t * Math.PI * 1.48;
      const spiralR = 0.34 * (1 - t * 0.16);

      const cx = 1.32 + Math.cos(phi) * spiralR * 0.92 - t * 0.08;
      const cy = 1.08 + Math.sin(phi) * spiralR * 0.95 + (1 - t) * 0.16;
      const cz = side * (0.14 + Math.pow(t, 0.78) * 0.44 + Math.sin(t * Math.PI) * 0.08);

      // Tapered horn tube thickness with subtle organic rings
      const ridge = 1 + 0.14 * Math.sin(t * Math.PI * 18);
      const tubeR = (0.105 * (1 - t * 0.74) + 0.018) * ridge;
      const a = rand() * Math.PI * 2;
      const ny = Math.cos(a);
      const nz = Math.sin(a);
      const nx = Math.sin(a + phi) * 0.35;

      particles.push({
        x: cx + nx * tubeR * 0.65,
        y: cy + ny * tubeR,
        z: cz + nz * tubeR,
        nx,
        ny,
        nz,
        part: 'horn',
        size: 0.95 + (1 - t * 0.45) * 0.95,
        phase: t * 6.28,
        shade: 0.7 + (1 - t) * 0.3,
      });
    }
  }

  // 4. Four slender, slightly striding legs & hooves
  const legs: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [
    // Front-left (stepping gently forward into 2027)
    [[0.72, -0.10, 0.34], [0.80, -0.72, 0.35], [0.92, -1.32, 0.34]],
    // Front-right (planted)
    [[0.58, -0.10, -0.34], [0.60, -0.72, -0.35], [0.56, -1.32, -0.34]],
    // Back-left (classic subtle hock bend)
    [[-0.78, -0.05, 0.36], [-0.94, -0.68, 0.37], [-0.84, -1.32, 0.35]],
    // Back-right (striding)
    [[-0.90, -0.05, -0.36], [-1.08, -0.68, -0.37], [-1.14, -1.32, -0.35]],
  ];

  const segCount = Math.round(48 * scale);
  for (const [top, knee, hoof] of legs) {
    sampleTaperedTube(top, knee, 0.145, 0.095, segCount, 'leg', rand, particles, 0.75, 1.25);
    sampleTaperedTube(knee, hoof, 0.095, 0.072, segCount, 'leg', rand, particles, 0.72, 1.2);
    // Subtle hoof accent
    sampleTaperedTube(
      [hoof[0], hoof[1] + 0.08, hoof[2]],
      [hoof[0] + 0.05, hoof[1] - 0.02, hoof[2]],
      0.08,
      0.09,
      Math.round(14 * scale),
      'horn',
      rand,
      particles,
      0.75,
      1.15
    );
  }

  // 5. Blue-noise farthest-point selection for 64 evenly distributed blessing anchors
  //    on the outer wool shell (lifted slightly outward along normal so text floats cleanly)
  const anchors: BlessingAnchor[] = [];
  const desiredAnchors = 64;
  if (woolSurfaceCandidates.length > 0) {
    // Pick a front-facing side seed point first so the #1 pinned blessing faces the viewer immediately!
    let firstIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < woolSurfaceCandidates.length; i++) {
      const c = woolSurfaceCandidates[i];
      // Prefer upper-mid front-right flank facing default camera (+Z, slightly +X)
      const score = c.z * 2.0 + c.y * 0.8 - Math.abs(c.x - 0.15) * 1.2;
      if (score > bestScore) {
        bestScore = score;
        firstIdx = i;
      }
    }

    const chosenIndices = new Set<number>([firstIdx]);
    const pushLifted = (c: BlessingAnchor) => {
      const lift = 0.13;
      anchors.push({
        x: c.x + c.nx * lift,
        y: c.y + c.ny * lift,
        z: c.z + c.nz * lift,
        nx: c.nx,
        ny: c.ny,
        nz: c.nz,
      });
    };
    pushLifted(woolSurfaceCandidates[firstIdx]);

    while (anchors.length < desiredAnchors && chosenIndices.size < woolSurfaceCandidates.length) {
      let bestIdx = -1;
      let maxMinDistSq = -1;
      for (let i = 0; i < woolSurfaceCandidates.length; i++) {
        if (chosenIndices.has(i)) continue;
        const c = woolSurfaceCandidates[i];
        let minDistSq = Infinity;
        for (let j = 0; j < anchors.length; j++) {
          const a = anchors[j];
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const dz = c.z - a.z;
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq < minDistSq) minDistSq = dSq;
        }
        if (minDistSq > maxMinDistSq) {
          maxMinDistSq = minDistSq;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) break;
      chosenIndices.add(bestIdx);
      pushLifted(woolSurfaceCandidates[bestIdx]);
    }
  }

  return { particles, anchors };
}
