// A small 3D stage shared by the inner-page heroes: a canvas with a perspective camera that
// you drag to spin (with inertia), a tap handler, a render loop that stops while the canvas is
// off screen or the tab is hidden, and a single still frame for reduced motion. Each scene
// supplies its own update and draw. Plain canvas 2D, no library.

// Node runs this file directly in the tests, so the import needs its extension.
import { stepClock } from './clock.ts';

export type Pt = { x: number; y: number; d: number; k: number };

export const BONE = '237,233,225';
export const SIGNAL = '255,90,31';
export const STONE = '163,156,144';
export const MONO = '"IBM Plex Mono", monospace';

export interface Stage {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  scale: number;
  /** Project a scene point (x right, y away from the viewer, z up) to the canvas. */
  project(x: number, y: number, z: number): Pt;
  poly(pts: Pt[], fill: string | null, stroke?: string | null, lw?: number): void;
  line(a: Pt, b: Pt, stroke: string, lw?: number): void;
  glow(p: Pt, r: number, rgb: string, a?: number): void;
}

export interface SceneOptions {
  yaw: number;
  pitch: number;
  pitchMin: number;
  pitchMax: number;
  /** Scene units across the canvas width and height that must fit. */
  span: [number, number];
  /** Where the scene origin sits, as fractions of the canvas. */
  centre?: [number, number];
  /** Yaw drift per step when nobody is touching it. */
  drift?: number;
  /** Advances the scene by one step of 1/60 second. A frame may run none, one or a few. */
  update?(now: number): void;
  draw(s: Stage, now: number): void;
  tap?(): void;
  label?(): string;
}

export function runStage(root: HTMLElement, still: boolean, o: SceneOptions) {
  const canvas = root.querySelector('canvas')!;
  const coord = root.querySelector<HTMLElement>('[data-coord]');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let yaw = o.yaw, pitch = o.pitch, yawV = 0, pitchV = 0, tilt = 0, tiltTarget = 0;
  let cx = 0, cy = 0;
  let dragging = false, dragId = 0, moved = 0, lastX = 0, lastY = 0, lastTouch = performance.now();
  let onScreen = true, raf = 0;
  const clock = stepClock();

  const stage: Stage = {
    ctx, w: 0, h: 0, scale: 1,
    project(x, y, z) {
      const yw = yaw + tilt;
      const c = Math.cos(yw), s = Math.sin(yw);
      const x1 = x * c - y * s, y1 = x * s + y * c;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const depth = y1 * cp - z * sp;
      const up = y1 * sp + z * cp;
      const k = 520 / (520 + depth);
      return { x: cx + x1 * stage.scale * k, y: cy - up * stage.scale * k, d: depth, k };
    },
    poly(pts, fill, stroke = null, lw = 1) {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    },
    line(a, b, stroke, lw = 1) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    },
    glow(p, r, rgb, a = 0.9) {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    },
  };

  const render = (now: number) => {
    ctx.clearRect(0, 0, stage.w, stage.h);
    o.draw(stage, now);
  };

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    stage.w = r.width; stage.h = r.height;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    stage.scale = Math.min(r.width / o.span[0], r.height / o.span[1]);
    const [fx, fy] = o.centre ?? [0.5, 0.5];
    cx = r.width * fx; cy = r.height * fy;
    if (still) render(performance.now());
  }

  const active = () => onScreen && !document.hidden;

  function step(now: number) {
    if (!dragging) {
      yaw += yawV;
      pitch += pitchV;
      yawV *= 0.95;
      pitchV *= 0.9;
      if (now - lastTouch > 2500) yaw += o.drift ?? 0.0016;
    }
    tilt += (tiltTarget - tilt) * 0.06;
    o.update?.(now);
  }

  function frame(now: number) {
    raf = 0;
    if (!active()) return;
    for (let due = clock.steps(now); due > 0; due--) step(now);
    // Every frame, not every step: a drag can move the pitch between steps.
    pitch = Math.min(o.pitchMax, Math.max(o.pitchMin, pitch));
    render(now);
    setLabel();
    raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (!active() || still) return;
    clock.restart();
    if (!raf) raf = requestAnimationFrame(frame);
  }

  let shown = '';
  const setLabel = () => {
    const text = o.label?.() ?? '';
    if (coord && text && text !== shown) coord.textContent = shown = text;
  };

  new ResizeObserver(resize).observe(canvas);
  root.classList.add('is-live');
  resize();

  // Nothing to drag or tap: keep the page's own caption, and don't show the grab cursor.
  if (still) {
    canvas.style.cursor = 'default';
    render(performance.now());
    return;
  }

  // One pointer at a time holds the model: the first finger, or the mouse with its main button.
  // Until it lets go, every other pointer is ignored.
  const ignored = (ev: PointerEvent) => dragging && ev.pointerId !== dragId;
  canvas.addEventListener('pointerdown', (ev) => {
    if (dragging || !ev.isPrimary || ev.button !== 0) return;
    dragging = true; dragId = ev.pointerId; moved = 0; lastX = ev.clientX; lastY = ev.clientY; lastTouch = performance.now();
    yawV = pitchV = 0;
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (ignored(ev)) return;
    const r = canvas.getBoundingClientRect();
    tiltTarget = ((ev.clientX - r.left) / r.width - 0.5) * 0.25;
    if (!dragging) return;
    const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    yaw += dx * 0.009; pitch -= dy * 0.006;
    yawV = dx * 0.009; pitchV = -dy * 0.006;
    lastX = ev.clientX; lastY = ev.clientY; lastTouch = performance.now();
  });
  // Let go of the model. It spins on only if the pointer was still moving, not if it was held still first.
  const release = () => {
    dragging = false;
    // The press zeroed the speeds, so if there is any speed here, lastTouch is the time of the last move.
    if (performance.now() - lastTouch > 100) yawV = pitchV = 0;
  };
  canvas.addEventListener('pointerup', (ev) => {
    if (!dragging || ignored(ev)) return;
    release(); lastTouch = performance.now();
    if (moved < 6 && o.tap) { o.tap(); setLabel(); }
  });
  canvas.addEventListener('pointercancel', (ev) => { if (dragging && !ignored(ev)) release(); });
  canvas.addEventListener('pointerleave', (ev) => { if (!ignored(ev)) tiltTarget = 0; });

  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);

  setLabel();
  wake();
}
