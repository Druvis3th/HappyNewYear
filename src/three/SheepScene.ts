import * as THREE from 'three';
import type { BlessingItem } from '../types/blessing';
import type { ThemeSpec } from '../themes/themes';
import { folkAudio } from '../audio/folkShortTune';
import { generateSheepCloud, type BlessingAnchor, type SheepCloudData } from './sheepGeometry';
import { FireworkSystem } from './fireworks';

export interface SheepSceneController {
  setTheme(theme: ThemeSpec): void;
  setBlessings(blessings: BlessingItem[]): void;
  setMidnightMode(active: boolean): void;
  setVisible(visible: boolean): void;
  triggerFirework(ndcX?: number, ndcY?: number): void;
  flyInBlessing(blessing: BlessingItem): void;
  focusBlessing(id: string): void;
  dispose(): void;
}

interface BlessingNodeVisual {
  blessing: BlessingItem;
  anchor: BlessingAnchor;
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  texture: THREE.CanvasTexture;
  baseScaleX: number;
  baseScaleY: number;
  pulse: number; // 0..1 highlight pulse
}

interface FlyingComet {
  blessing: BlessingItem;
  mesh: THREE.Sprite;
  start: THREE.Vector3;
  ctrl: THREE.Vector3;
  end: THREE.Vector3;
  elapsed: number;
  duration: number;
}

const SHEEP_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMidnight;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    // Gentle organic breathing along surface
    float breath = sin(uTime * 1.35 + aPhase) * 0.016;
    pos += normalize(position + vec3(0.0001)) * breath;

    // Subtle celebration shimmer wave at midnight
    float wave = 0.0;
    if (uMidnight > 0.01) {
      wave = sin(position.x * 2.4 - uTime * 3.8 + aPhase) * 0.5 + 0.5;
      pos.y += wave * 0.025 * uMidnight;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.82 + 0.18 * sin(uTime * 2.2 + aPhase * 1.7);
    float midnightBoost = 1.0 + wave * 0.35 * uMidnight;

    gl_PointSize = aSize * uPixelRatio * (18.5 / max(1.5, -mvPosition.z)) * twinkle * midnightBoost;

    vColor = aColor * (0.94 + 0.16 * twinkle + wave * 0.22 * uMidnight);
    vAlpha = clamp(0.72 + 0.25 * twinkle, 0.35, 1.0);
  }
`;

const SHEEP_FRAGMENT_SHADER = /* glsl */ `
  uniform float uIsLight;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Crisp luminous core + soft outer halo
    float core = smoothstep(0.5, 0.08, d);
    float glow = pow(core, uIsLight > 0.5 ? 1.25 : 1.85);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

function createSoftDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.28, 'rgba(255, 255, 255, 0.82)');
  g.addColorStop(0.65, 'rgba(255, 255, 255, 0.2)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createBlessingLabelTexture(
  blessing: BlessingItem,
  theme: ThemeSpec
): { texture: THREE.CanvasTexture; aspect: number } {
  const t3 = theme.three;
  const isUser = !blessing.isSeed;
  const isPinned = Boolean(blessing.pinned);
  const label = blessing.shortLabel;

  const dpr = 2;
  const fontSize = isPinned ? 26 : isUser ? 24 : 20;
  const fontFamily =
    theme.id === 'cyber'
      ? '"JetBrains Mono", "Cascadia Mono", "PingFang SC", "Microsoft YaHei", monospace'
      : '"Noto Serif SC", "Songti SC", "STSong", "PingFang SC", serif';
  const fontWeight = isPinned || isUser ? '600' : '500';

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  const textMetrics = mCtx.measureText(label);

  const dotSpace = isUser ? 20 : 12;
  const padX = isUser ? 22 : 14;
  const padY = isUser ? 14 : 10;
  const w = Math.max(92, Math.ceil(textMetrics.width + padX * 2 + dotSpace));
  const h = Math.ceil(fontSize + padY * 2);

  const canvas = document.createElement('canvas');
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  if (isUser) {
    // Refined Neo-Chinese gilded lacquer plaque tag (square-chamfered with double hairline + diamond seal)
    const r = 5;
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, h - 4, r);
    ctx.fillStyle = t3.userTextBg;
    ctx.fill();
    ctx.lineWidth = isPinned ? 1.8 : 1.25;
    ctx.strokeStyle = isPinned ? t3.pinnedTextBorder : t3.userTextBorder;
    ctx.stroke();

    // Subtle inner gilded hairline
    ctx.beginPath();
    ctx.roundRect(5, 5, w - 10, h - 10, 3);
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = isPinned
      ? 'rgba(246, 202, 114, 0.36)'
      : 'rgba(233, 185, 102, 0.24)';
    ctx.stroke();

    // Small diamond cinnabar/gold seal marker on the left
    const dx = padX + 2;
    const dy = h / 2;
    const dr = isPinned ? 4.4 : 3.5;
    ctx.beginPath();
    ctx.moveTo(dx, dy - dr);
    ctx.lineTo(dx + dr, dy);
    ctx.lineTo(dx, dy + dr);
    ctx.lineTo(dx - dr, dy);
    ctx.closePath();
    ctx.fillStyle = isPinned ? '#f4c675' : '#d6513c';
    ctx.shadowColor = t3.hornColor;
    ctx.shadowBlur = 7;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = isPinned ? t3.pinnedTextColor : t3.userTextColor;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, padX + 14, h / 2 + 1);
  } else {
    // Poetic floating typography woven into the sheep fleece
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.shadowColor = t3.seedTextGlow;
    ctx.shadowBlur = theme.colorScheme === 'light' ? 6 : 12;
    ctx.fillStyle = t3.seedTextColor;
    ctx.fillText(label, w / 2, h / 2 + 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { texture, aspect: w / h };
}

export class SheepScene implements SheepSceneController {
  private container: HTMLElement;
  private theme: ThemeSpec;
  private blessings: BlessingItem[] = [];
  private onSelectBlessing: (b: BlessingItem) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sheepRoot: THREE.Group;
  private cloud: SheepCloudData;
  private isMobile: boolean;
  private reducedMotion: boolean;

  private sheepPoints!: THREE.Points;
  private sheepMaterial!: THREE.ShaderMaterial;
  private groundGroup!: THREE.Group;
  private groundRings: THREE.LineLoop[] = [];
  private gridHelper: THREE.GridHelper | null = null;

  private ambientPoints!: THREE.Points;
  private ambientBasePos!: Float32Array;
  private ambientMaterial!: THREE.PointsMaterial;

  private blessingGroup: THREE.Group;
  private blessingNodes: BlessingNodeVisual[] = [];
  private dotTexture: THREE.CanvasTexture;
  private fireworks: FireworkSystem;
  private comets: FlyingComet[] = [];

  // Orbit & inertia state
  private rotY = -0.34; // Slight 3/4 view showing profile, horns & wool depth immediately
  private rotX = 0.08;
  private targetRotY = -0.34;
  private targetRotX = 0.08;
  private isDragging = false;
  private lastPointer = { x: 0, y: 0 };
  private pointerMoved = 0;
  private idleResumeDelay = 0;

  // Midnight celebration state
  private midnightActive = false;
  private midnightBlend = 0;
  private midnightFireworkTimer = 0;
  private ambientFireworkTimer = 2.8;

  // Raycaster
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private hoveredNodeId: string | null = null;

  private rafId = 0;
  private clock = new THREE.Clock();
  private elapsedTotal = 0;
  private disposed = false;
  private isVisible = true;

  constructor(
    container: HTMLElement,
    theme: ThemeSpec,
    onSelectBlessing: (b: BlessingItem) => void
  ) {
    this.container = container;
    this.theme = theme;
    this.onSelectBlessing = onSelectBlessing;
    this.isMobile = window.innerWidth < 768;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    const maxDpr = this.isMobile ? 1.65 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setClearColor(theme.three.bgClearHex, theme.three.bgClearAlpha);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, w / Math.max(h, 1), 0.1, 100);
    this.updateCameraDistance(w, h);

    this.dotTexture = createSoftDotTexture();

    // Sheep root group (rotated by user drag & gentle auto-orbit)
    this.sheepRoot = new THREE.Group();
    this.sheepRoot.position.y = this.isMobile ? -0.22 : -0.34;
    this.scene.add(this.sheepRoot);

    this.blessingGroup = new THREE.Group();
    this.sheepRoot.add(this.blessingGroup);

    // Generate 3D sheep cloud + blue-noise blessing anchors
    this.cloud = generateSheepCloud(this.isMobile);
    this.buildSheepParticles();
    this.buildGroundRings();
    this.buildAmbientDust();

    // Fireworks layer placed behind the sheep in world space
    this.fireworks = new FireworkSystem(this.scene, this.dotTexture);
    this.fireworks.setTheme(theme.three.fireworkPalette, theme.three.additiveBlending);

    // Events
    window.addEventListener('resize', this.onResize);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    this.clock.start();
    this.animate();
  }

  private updateCameraDistance(w: number, h: number) {
    const aspect = w / Math.max(h, 1);
    // Keep clean breathing room below the top countdown header and above the bottom dock
    const z = aspect < 0.72 ? 8.8 : aspect < 1.15 ? 7.6 : 6.95;
    this.camera.position.set(0, 0.42, z);
    this.camera.lookAt(0, 0.04, 0);
  }

  private buildSheepParticles() {
    const count = this.cloud.particles.length;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const p = this.cloud.particles[i];
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
      sizes[i] = p.size * (this.isMobile ? 1.18 : 1.08);
      phases[i] = p.phase;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.sheepMaterial = new THREE.ShaderMaterial({
      vertexShader: SHEEP_VERTEX_SHADER,
      fragmentShader: SHEEP_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: this.theme.three.additiveBlending
        ? THREE.AdditiveBlending
        : THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uMidnight: { value: 0 },
        uIsLight: { value: this.theme.colorScheme === 'light' ? 1 : 0 },
      },
    });

    this.sheepPoints = new THREE.Points(geometry, this.sheepMaterial);
    this.sheepRoot.add(this.sheepPoints);
    this.applySheepColors();
  }

  private applySheepColors() {
    const t3 = this.theme.three;
    const cWool0 = new THREE.Color(t3.woolColors[0]);
    const cWool1 = new THREE.Color(t3.woolColors[1]);
    const cWool2 = new THREE.Color(t3.woolColors[2]);
    const cHorn = new THREE.Color(t3.hornColor);
    const cLeg = new THREE.Color(t3.legColor);
    const tmp = new THREE.Color();

    const colAttr = this.sheepPoints.geometry.getAttribute('aColor') as THREE.BufferAttribute;
    const arr = colAttr.array as Float32Array;

    for (let i = 0; i < this.cloud.particles.length; i++) {
      const p = this.cloud.particles[i];
      if (p.part === 'horn') {
        tmp.copy(cHorn);
      } else if (p.part === 'leg') {
        tmp.copy(cLeg);
      } else if (p.part === 'head') {
        tmp.copy(cWool0).lerp(cWool1, 0.35);
      } else {
        // Multi-stop gradient across wool fleece for sculptural volume
        if (p.shade > 0.55) {
          tmp.copy(cWool1).lerp(cWool0, (p.shade - 0.55) / 0.45);
        } else {
          tmp.copy(cWool2).lerp(cWool1, p.shade / 0.55);
        }
      }
      arr[i * 3] = tmp.r;
      arr[i * 3 + 1] = tmp.g;
      arr[i * 3 + 2] = tmp.b;
    }

    colAttr.needsUpdate = true;
    this.sheepMaterial.blending = t3.additiveBlending
      ? THREE.AdditiveBlending
      : THREE.NormalBlending;
    this.sheepMaterial.uniforms.uIsLight.value = this.theme.colorScheme === 'light' ? 1 : 0;
    this.sheepMaterial.needsUpdate = true;
  }

  private buildGroundRings() {
    this.groundGroup = new THREE.Group();
    this.groundGroup.position.y = -1.39;
    this.sheepRoot.add(this.groundGroup);

    const ringRadii = [1.85, 2.38];
    for (let idx = 0; idx < ringRadii.length; idx++) {
      const r = ringRadii[idx];
      const segs = 96;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.85));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color(this.theme.three.groundRingColor),
        transparent: true,
        opacity: idx === 0 ? 0.24 : 0.11,
      });
      const loop = new THREE.LineLoop(geo, mat);
      this.groundGroup.add(loop);
      this.groundRings.push(loop);
    }

    // Technical grid ring visible only in Cyber theme
    const grid = new THREE.GridHelper(7.5, 16, 0x4de8d6, 0x193640);
    grid.position.y = -0.02;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.22;
    grid.visible = this.theme.id === 'cyber';
    this.groundGroup.add(grid);
    this.gridHelper = grid;
  }

  private buildAmbientDust() {
    const count = this.isMobile ? 210 : 380;
    const positions = new Float32Array(count * 3);
    this.ambientBasePos = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 15;
      const y = (Math.random() - 0.5) * 9.5;
      const z = -2.0 - Math.random() * 7.5;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.ambientBasePos[i * 3] = x;
      this.ambientBasePos[i * 3 + 1] = y;
      this.ambientBasePos[i * 3 + 2] = z;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.ambientMaterial = new THREE.PointsMaterial({
      size: this.theme.three.ambientMode === 'snow' ? 0.14 : 0.09,
      color: new THREE.Color(this.theme.three.ambientDustColor),
      map: this.dotTexture,
      transparent: true,
      opacity: this.theme.three.ambientMode === 'snow' ? 0.8 : 0.45,
      depthWrite: false,
      blending: this.theme.three.additiveBlending
        ? THREE.AdditiveBlending
        : THREE.NormalBlending,
    });

    this.ambientPoints = new THREE.Points(geometry, this.ambientMaterial);
    this.scene.add(this.ambientPoints);
  }

  private rebuildBlessingNodes(pulseId?: string) {
    // Clean previous sprites & textures
    for (const node of this.blessingNodes) {
      this.blessingGroup.remove(node.sprite);
      node.material.dispose();
      node.texture.dispose();
    }
    this.blessingNodes = [];

    // Prioritize pinned -> real user blessings -> pre-seeded ambient blessings
    const sorted = [...this.blessings].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (Boolean(a.isSeed) !== Boolean(b.isSeed)) return a.isSeed ? 1 : -1;
      return b.createdAt.localeCompare(a.createdAt);
    });

    const maxVisible = Math.min(
      sorted.length,
      this.cloud.anchors.length,
      this.isMobile ? 24 : 38
    );

    for (let i = 0; i < maxVisible; i++) {
      const blessing = sorted[i];
      const anchor = this.cloud.anchors[i];
      const { texture, aspect } = createBlessingLabelTexture(blessing, this.theme);

      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      });

      const sprite = new THREE.Sprite(material);
      sprite.position.set(anchor.x, anchor.y, anchor.z);

      const isUser = !blessing.isSeed;
      const baseH = blessing.pinned ? 0.22 : isUser ? 0.195 : 0.15;
      const baseW = baseH * aspect;
      sprite.scale.set(baseW, baseH, 1);
      sprite.userData.blessingId = blessing.id;
      // Render real user tags cleanly above seed words
      sprite.renderOrder = isUser ? 4 : 2;

      this.blessingGroup.add(sprite);
      this.blessingNodes.push({
        blessing,
        anchor,
        sprite,
        material,
        texture,
        baseScaleX: baseW,
        baseScaleY: baseH,
        pulse: pulseId && blessing.id === pulseId ? 1.0 : 0,
      });
    }
  }

  setTheme(theme: ThemeSpec) {
    this.theme = theme;
    this.renderer.setClearColor(theme.three.bgClearHex, theme.three.bgClearAlpha);
    this.applySheepColors();

    // Update ground rings & cyber grid
    for (let i = 0; i < this.groundRings.length; i++) {
      const mat = this.groundRings[i].material as THREE.LineBasicMaterial;
      mat.color.set(theme.three.groundRingColor);
      mat.opacity =
        theme.colorScheme === 'light'
          ? i === 0
            ? 0.3
            : 0.16
          : i === 0
            ? 0.24
            : 0.11;
    }
    if (this.gridHelper) {
      this.gridHelper.visible = theme.id === 'cyber';
    }

    // Update ambient dust
    this.ambientMaterial.color.set(theme.three.ambientDustColor);
    this.ambientMaterial.size = theme.three.ambientMode === 'snow' ? 0.15 : 0.095;
    this.ambientMaterial.opacity = theme.three.ambientMode === 'snow' ? 0.85 : 0.48;
    this.ambientMaterial.blending = theme.three.additiveBlending
      ? THREE.AdditiveBlending
      : THREE.NormalBlending;
    this.ambientMaterial.needsUpdate = true;

    this.fireworks.setTheme(theme.three.fireworkPalette, theme.three.additiveBlending);
    this.rebuildBlessingNodes();
  }

  setBlessings(blessings: BlessingItem[]) {
    this.blessings = blessings;
    this.rebuildBlessingNodes();
  }

  setMidnightMode(active: boolean) {
    const justEntered = active && !this.midnightActive;
    this.midnightActive = active;
    if (justEntered) {
      this.midnightFireworkTimer = 0.45;
      // Launch a graceful celebratory salvo behind the 3D sheep
      this.fireworks.spawnAt(-2.6, 1.9, -3.9, 1.15, false);
      this.fireworks.spawnAt(2.5, 2.2, -4.4, 1.15, false);
    }
  }

  setVisible(visible: boolean) {
    if (this.isVisible === visible) return;
    this.isVisible = visible;
    if (visible && !this.disposed) {
      this.clock.getDelta(); // Reset delta jump after pause
      this.animate();
    } else {
      cancelAnimationFrame(this.rafId);
    }
  }

  triggerFirework(ndcX?: number, ndcY?: number) {
    if (typeof ndcX === 'number' && typeof ndcY === 'number') {
      const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
      const dir = vec.sub(this.camera.position).normalize();
      const targetZ = -3.9;
      const dist = (targetZ - this.camera.position.z) / dir.z;
      const pos = this.camera.position.clone().add(dir.multiplyScalar(dist));
      this.fireworks.spawnAt(
        THREE.MathUtils.clamp(pos.x, -4.4, 4.4),
        THREE.MathUtils.clamp(pos.y, 0.55, 3.0),
        targetZ,
        1.08,
        false
      );
    } else {
      this.fireworks.spawnRandomBackdrop(1.12, false);
    }
  }

  flyInBlessing(blessing: BlessingItem) {
    // Update blessings list first (keep new blessing near front, right after pinned)
    const exists = this.blessings.some((b) => b.id === blessing.id);
    if (!exists) {
      this.blessings = [blessing, ...this.blessings];
    }

    // Determine target anchor index (right after pinned items)
    const pinnedCount = this.blessings.filter((b) => b.pinned).length;
    const slotIdx = Math.min(pinnedCount, this.cloud.anchors.length - 1);
    const anchor = this.cloud.anchors[slotIdx] ?? { x: 0.2, y: 0.4, z: 0.8 };

    // Smoothly turn the sheep so the target anchor faces the viewer (+Z)
    const desiredY = Math.atan2(anchor.x, anchor.z);
    this.targetRotY = -desiredY;
    this.targetRotX = 0.08;
    this.idleResumeDelay = 5.0;

    // Launch comet from bottom composer into the sheep coat
    const cometMat = new THREE.SpriteMaterial({
      map: this.dotTexture,
      color: new THREE.Color(this.theme.three.hornColor),
      transparent: true,
      opacity: 1,
      blending: this.theme.three.additiveBlending
        ? THREE.AdditiveBlending
        : THREE.NormalBlending,
      depthWrite: false,
    });
    const cometSprite = new THREE.Sprite(cometMat);
    cometSprite.scale.set(0.45, 0.45, 1);

    const start = new THREE.Vector3(0, -2.2, 2.8);
    const end = new THREE.Vector3(anchor.x, anchor.y, anchor.z);
    const ctrl = new THREE.Vector3(
      (start.x + end.x) * 0.5 + (Math.random() - 0.5) * 1.1,
      Math.max(start.y, end.y) + 1.35,
      2.2
    );

    cometSprite.position.copy(start);
    this.sheepRoot.add(cometSprite);

    this.comets.push({
      blessing,
      mesh: cometSprite,
      start,
      ctrl,
      end,
      elapsed: 0,
      duration: 0.78,
    });
  }

  focusBlessing(id: string) {
    const node = this.blessingNodes.find((n) => n.blessing.id === id);
    if (!node) return;
    // Rotate sheep so the anchor turns to face camera (+Z)
    const angle = Math.atan2(node.anchor.x, node.anchor.z);
    this.targetRotY = -angle;
    this.targetRotX = THREE.MathUtils.clamp(node.anchor.y * 0.14, -0.35, 0.35);
    this.idleResumeDelay = 5.0;
    node.pulse = 1.0;
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.isMobile = w < 768;
    this.sheepRoot.position.y = this.isMobile ? -0.22 : -0.34;
    const maxDpr = this.isMobile ? 1.65 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(w, h);
    this.camera.aspect = w / Math.max(h, 1);
    this.camera.updateProjectionMatrix();
    this.updateCameraDistance(w, h);
    this.sheepMaterial.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
  };

  private updatePointerNdc(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private raycastFrontBlessing(): BlessingNodeVisual | null {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const frontSprites = this.blessingNodes
      .filter((n) => n.material.opacity > 0.35)
      .map((n) => n.sprite);

    const hits = this.raycaster.intersectObjects(frontSprites, false);
    if (hits.length === 0) return null;

    const hitId = hits[0].object.userData.blessingId as string | undefined;
    if (!hitId) return null;
    return this.blessingNodes.find((n) => n.blessing.id === hitId) ?? null;
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.isDragging = true;
    this.pointerMoved = 0;
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.idleResumeDelay = 3.5;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.isDragging) {
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.pointerMoved += Math.hypot(dx, dy);
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.targetRotY += dx * 0.0075;
      this.targetRotX = THREE.MathUtils.clamp(this.targetRotX + dy * 0.0055, -0.52, 0.52);
      this.idleResumeDelay = 3.5;
      return;
    }

    // Hover feedback on desktop pointer
    if (e.pointerType === 'mouse') {
      this.updatePointerNdc(e);
      const hovered = this.raycastFrontBlessing();
      this.hoveredNodeId = hovered ? hovered.blessing.id : null;
      this.renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.renderer.domElement.style.cursor = 'grab';

    // Treat short press/tap as click: either open blessing card or fire sky firework
    if (this.pointerMoved < 8) {
      this.updatePointerNdc(e);
      const hitNode = this.raycastFrontBlessing();
      if (hitNode) {
        hitNode.pulse = 1.0;
        folkAudio.playSfx('tab');
        this.onSelectBlessing(hitNode.blessing);
      } else {
        folkAudio.playSfx('firework');
        this.triggerFirework(this.pointerNdc.x, this.pointerNdc.y);
      }
    }
  };

  private updateAmbientDust(dt: number) {
    const posAttr = this.ambientPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const pos = posAttr.array as Float32Array;
    const mode = this.theme.three.ambientMode;
    const speedFactor = this.reducedMotion ? 0.25 : 1.0;

    for (let i = 0; i < pos.length; i += 3) {
      if (mode === 'snow') {
        pos[i + 1] -= 0.48 * dt * speedFactor;
        pos[i] += Math.sin(this.elapsedTotal * 0.8 + i) * 0.14 * dt * speedFactor;
        if (pos[i + 1] < -4.8) pos[i + 1] = 4.8;
      } else if (mode === 'embers') {
        pos[i + 1] += 0.34 * dt * speedFactor;
        pos[i] += Math.cos(this.elapsedTotal * 0.9 + i) * 0.1 * dt * speedFactor;
        if (pos[i + 1] > 4.8) pos[i + 1] = -4.8;
      } else {
        pos[i + 1] =
          this.ambientBasePos[i + 1] +
          Math.sin(this.elapsedTotal * 0.45 + i * 0.13) * 0.16 * speedFactor;
      }
    }
    posAttr.needsUpdate = true;
  }

  private updateComets(dt: number) {
    for (let i = this.comets.length - 1; i >= 0; i--) {
      const c = this.comets[i];
      c.elapsed += dt;
      const t = Math.min(1, c.elapsed / c.duration);
      // Cubic ease-out quadratic bezier
      const e = 1 - Math.pow(1 - t, 3);
      const inv = 1 - e;
      const x = inv * inv * c.start.x + 2 * inv * e * c.ctrl.x + e * e * c.end.x;
      const y = inv * inv * c.start.y + 2 * inv * e * c.ctrl.y + e * e * c.end.y;
      const z = inv * inv * c.start.z + 2 * inv * e * c.ctrl.z + e * e * c.end.z;
      c.mesh.position.set(x, y, z);

      const s = 0.52 * (1 - t * 0.45);
      c.mesh.scale.set(s, s, 1);

      if (t >= 1) {
        this.sheepRoot.remove(c.mesh);
        (c.mesh.material as THREE.SpriteMaterial).dispose();
        this.comets.splice(i, 1);

        // Light up the blessing on the sheep coat + launch celebratory golden firework behind!
        this.rebuildBlessingNodes(c.blessing.id);
        this.fireworks.spawnAt((Math.random() - 0.5) * 3.6, 1.65 + Math.random() * 0.85, -3.8, 1.18, true);
      }
    }
  }

  private updateBlessingDepthFading(dt: number) {
    const worldPos = new THREE.Vector3();
    for (const node of this.blessingNodes) {
      node.sprite.getWorldPosition(worldPos);
      // Front of sheep is positive Z (+1.3), back is negative Z (-1.3)
      const normalizedZ = THREE.MathUtils.clamp((worldPos.z + 1.25) / 2.5, 0, 1);

      const isUser = !node.blessing.isSeed;
      const isHovered = this.hoveredNodeId === node.blessing.id;

      // Decay highlight pulse smoothly
      if (node.pulse > 0) {
        node.pulse = Math.max(0, node.pulse - dt * 0.65);
      }

      const isLight = this.theme.colorScheme === 'light';
      const minOpacity = isUser ? (isLight ? 0.34 : 0.24) : isLight ? 0.22 : 0.11;
      const maxOpacity = isUser ? 0.98 : isLight ? 0.88 : 0.76;
      let opacity = THREE.MathUtils.lerp(minOpacity, maxOpacity, Math.pow(normalizedZ, 1.25));
      if (isHovered || node.pulse > 0.05) {
        opacity = Math.min(1, opacity + 0.35);
      }
      node.material.opacity = opacity;

      const depthScale = THREE.MathUtils.lerp(0.76, 1.08, normalizedZ);
      const hoverBoost = isHovered ? 1.14 : 1.0;
      const pulseBoost = 1 + Math.sin(node.pulse * Math.PI * 3) * 0.18 * node.pulse;
      const totalScale = depthScale * hoverBoost * pulseBoost;
      node.sprite.scale.set(
        node.baseScaleX * totalScale,
        node.baseScaleY * totalScale,
        1
      );
    }
  }

  private animate = () => {
    if (this.disposed || !this.isVisible) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsedTotal += dt;

    // Gentle auto-orbit resumes cleanly after user stops dragging
    if (!this.isDragging) {
      if (this.idleResumeDelay > 0) {
        this.idleResumeDelay = Math.max(0, this.idleResumeDelay - dt);
      } else {
        const orbitSpeed = this.reducedMotion ? 0.05 : this.midnightActive ? 0.25 : 0.175;
        this.targetRotY += orbitSpeed * dt;
      }
    }

    // Smooth rotational damping
    this.rotY += (this.targetRotY - this.rotY) * Math.min(1, dt * 6.5);
    this.rotX += (this.targetRotX - this.rotX) * Math.min(1, dt * 6.5);
    this.sheepRoot.rotation.y = this.rotY;
    this.sheepRoot.rotation.x = this.rotX;

    // Midnight transition blend & rhythmic fireworks
    const targetMidnight = this.midnightActive ? 1 : 0;
    this.midnightBlend += (targetMidnight - this.midnightBlend) * Math.min(1, dt * 2.5);
    this.sheepMaterial.uniforms.uTime.value = this.elapsedTotal;
    this.sheepMaterial.uniforms.uMidnight.value = this.midnightBlend;

    if (!this.reducedMotion) {
      if (this.midnightActive) {
        this.midnightFireworkTimer -= dt;
        if (this.midnightFireworkTimer <= 0) {
          this.fireworks.spawnRandomBackdrop(0.95 + Math.random() * 0.3);
          this.midnightFireworkTimer = 0.85 + Math.random() * 0.75;
        }
      } else {
        this.ambientFireworkTimer -= dt;
        if (this.ambientFireworkTimer <= 0) {
          this.fireworks.spawnRandomBackdrop(0.78 + Math.random() * 0.22);
          this.ambientFireworkTimer = 3.4 + Math.random() * 2.0;
        }
      }
    }

    this.updateAmbientDust(dt);
    this.updateComets(dt);
    this.updateBlessingDepthFading(dt);
    this.fireworks.update(dt);

    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);

    for (const node of this.blessingNodes) {
      node.material.dispose();
      node.texture.dispose();
    }
    this.blessingNodes = [];

    for (const comet of this.comets) {
      (comet.mesh.material as THREE.SpriteMaterial).dispose();
    }
    this.comets = [];

    this.fireworks.dispose();
    this.sheepPoints.geometry.dispose();
    this.sheepMaterial.dispose();
    this.ambientPoints.geometry.dispose();
    this.ambientMaterial.dispose();
    this.dotTexture.dispose();

    for (const ring of this.groundRings) {
      ring.geometry.dispose();
      (ring.material as THREE.Material).dispose();
    }
    if (this.gridHelper) {
      this.gridHelper.geometry.dispose();
      (this.gridHelper.material as THREE.Material).dispose();
    }

    this.renderer.dispose();
    el.remove();
  }
}
