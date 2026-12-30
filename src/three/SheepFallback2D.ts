import type { BlessingItem } from '../types/blessing';
import type { ThemeSpec } from '../themes/themes';
import { generateSheepCloud, type SheepCloudData } from './sheepGeometry';

interface ProjectedHit {
  x: number;
  y: number;
  z: number;
  blessing: BlessingItem;
}

/**
 * Lightweight 2D Canvas 3D-projection fallback when WebGL is unavailable or blocked.
 * Renders the exact same 3D particle sheep + rotatable blessing labels cleanly.
 */
export class SheepFallback2D {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cloud: SheepCloudData;
  private theme: ThemeSpec;
  private blessings: BlessingItem[] = [];
  private onSelectBlessing: (b: BlessingItem) => void;

  private rotY = 0.35;
  private rotX = 0.08;
  private targetRotY = 0.35;
  private targetRotX = 0.08;
  private isDragging = false;
  private pointerStart = { x: 0, y: 0 };
  private lastPointer = { x: 0, y: 0 };
  private pointerMoved = 0;

  private rafId = 0;
  private lastTime = 0;
  private reducedMotion = false;
  private hits: ProjectedHit[] = [];

  constructor(
    container: HTMLElement,
    theme: ThemeSpec,
    onSelectBlessing: (b: BlessingItem) => void
  ) {
    this.container = container;
    this.theme = theme;
    this.onSelectBlessing = onSelectBlessing;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.cloud = generateSheepCloud(true);

    this.canvas = document.createElement('canvas');
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    this.canvas.style.touchAction = 'none';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;

    this.resize();
    window.addEventListener('resize', this.resize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  setTheme(theme: ThemeSpec) {
    this.theme = theme;
  }

  setBlessings(blessings: BlessingItem[]) {
    this.blessings = blessings;
  }

  setMidnightMode(_active: boolean) {}
  setVisible(_visible: boolean) {}
  triggerFirework() {}
  flyInBlessing(blessing: BlessingItem) {
    this.blessings = [blessing, ...this.blessings.filter((b) => b.id !== blessing.id)];
  }
  focusBlessing(_id: string) {}

  private resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.pointerMoved = 0;
    this.pointerStart = { x: e.clientX, y: e.clientY };
    this.lastPointer = { x: e.clientX, y: e.clientY };
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointer.x;
    const dy = e.clientY - this.lastPointer.y;
    this.pointerMoved += Math.hypot(dx, dy);
    this.lastPointer = { x: e.clientX, y: e.clientY };
    this.targetRotY += dx * 0.008;
    this.targetRotX = Math.max(-0.55, Math.min(0.55, this.targetRotX + dy * 0.006));
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.pointerMoved < 8) {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      let closest: ProjectedHit | null = null;
      let bestDist = 42;
      for (const hit of this.hits) {
        const d = Math.hypot(hit.x - px, hit.y - py);
        if (d < bestDist) {
          bestDist = d;
          closest = hit;
        }
      }
      if (closest) {
        this.onSelectBlessing(closest.blessing);
      }
    }
    void this.pointerStart;
  };

  private project(x: number, y: number, z: number, cx: number, cy: number, scale: number) {
    const cosY = Math.cos(this.rotY);
    const sinY = Math.sin(this.rotY);
    const rx = x * cosY - z * sinY;
    const rz1 = x * sinY + z * cosY;

    const cosX = Math.cos(this.rotX);
    const sinX = Math.sin(this.rotX);
    const ry = y * cosX - rz1 * sinX;
    const rz = y * sinX + rz1 * cosX;

    const fov = 6.2;
    const depth = fov / (fov - rz);
    return {
      sx: cx + rx * scale * depth,
      sy: cy - ry * scale * depth,
      rz,
      depth,
    };
  }

  private loop = (now: number) => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (!this.isDragging) {
      this.targetRotY += (this.reducedMotion ? 0.05 : 0.16) * dt;
    }
    this.rotY += (this.targetRotY - this.rotY) * 0.1;
    this.rotX += (this.targetRotX - this.rotX) * 0.1;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const cx = w * 0.5;
    const cy = h * 0.51;
    const scale = Math.min(w, h) * 0.21;

    this.ctx.clearRect(0, 0, w, h);

    // Draw structural wool particles
    const t3 = this.theme.three;
    for (const p of this.cloud.particles) {
      const pr = this.project(p.x, p.y, p.z, cx, cy, scale);
      const alpha = Math.max(0.18, Math.min(0.95, 0.55 + pr.rz * 0.28));
      this.ctx.fillStyle = p.part === 'horn' ? t3.hornColor : p.part === 'leg' ? t3.legColor : t3.woolColors[0];
      this.ctx.globalAlpha = alpha;
      const r = Math.max(1, p.size * 1.15 * pr.depth);
      this.ctx.beginPath();
      this.ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Draw blessing word nodes
    this.hits = [];
    const maxNodes = Math.min(this.blessings.length, this.cloud.anchors.length, 32);
    this.ctx.font = '500 12px "Noto Serif SC", "PingFang SC", sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    for (let i = 0; i < maxNodes; i++) {
      const b = this.blessings[i];
      const a = this.cloud.anchors[i];
      const pr = this.project(a.x, a.y, a.z, cx, cy, scale);
      const alpha = Math.max(0.22, Math.min(1, 0.62 + pr.rz * 0.35));
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = !b.isSeed ? t3.userTextColor : t3.seedTextColor;
      this.ctx.fillText(b.shortLabel, pr.sx, pr.sy);
      if (pr.rz > -0.3) {
        this.hits.push({ x: pr.sx, y: pr.sy, z: pr.rz, blessing: b });
      }
    }
    this.ctx.globalAlpha = 1;
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.remove();
  }
}
