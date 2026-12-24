// The hero teardown: a small device drawn in 3D that bursts apart into its layers (enclosure,
// PCB, chips, silicon die, firmware) on a spring. Signals run along the PCB traces. Drag to spin
// it with inertia; tap to close it and open it again. Plain canvas 2D, no library.

// Node runs this file directly in the tests, so the import needs its extension.
import { stepClock } from './clock.ts';

type V2 = [number, number];
type Pt = { x: number; y: number; d: number; k: number };

const INK = "#000000";
const BONE = '237,233,225';
const SIGNAL = '255,90,31';
const STONE = '163,156,144';

interface Slab {
  id: string;
  label: string;
  x: number; y: number; w: number; d: number; h: number;
  z0: number; z1: number; // closed and exploded heights of the bottom face
  fill: string; edge: string;
  fade?: boolean; // only visible once opened
}

const BOARD = { w: 120, d: 80 };

const SLABS: Slab[] = [
  { id: 'base', label: 'Base', x: 0, y: 0, w: 128, d: 88, h: 7, z0: -7, z1: -46, fill: '22,22,22', edge: STONE },
  { id: 'pcb', label: 'PCB · UART · SWD', x: 0, y: 0, w: BOARD.w, d: BOARD.d, h: 2, z0: 0, z1: 0, fill: '26,24,22', edge: SIGNAL },
  { id: 'soc', label: 'SoC', x: -15, y: -5, w: 24, d: 24, h: 3.5, z0: 2, z1: 40, fill: '30,30,30', edge: BONE },
  { id: 'flash', label: 'SPI flash', x: 30, y: -18, w: 16, d: 10, h: 3, z0: 2, z1: 30, fill: '30,30,30', edge: BONE },
  { id: 'die', label: 'Silicon die', x: -15, y: -5, w: 17, d: 17, h: 1.2, z0: 3, z1: 80, fill: '40,22,14', edge: SIGNAL, fade: true },
  { id: 'cover', label: 'Enclosure', x: 0, y: 0, w: 128, d: 88, h: 6, z0: 5.5, z1: 116, fill: '28,28,28', edge: STONE },
];

// Firmware: a hex dump that floats up out of the flash chip.
const FIRMWARE = { x: 46, y: -30, w: 34, d: 20, z1: 64, rows: ['7F 45 4C 46 01 01', 'E9 03 02 20 C4 08', '00 80 FF 3F 55 AA', 'B0 0B 1E 55 C0 DE'] };

// Traces on the PCB, in board units (x right, y away from the viewer).
const TRACES: V2[][] = [
  [[-3, -12], [10, -12], [16, -18], [22, -18]],
  [[-3, -8], [12, -8], [18, -15], [22, -15]],
  [[-3, 0], [22, 0], [32.5, 10], [32.5, 22]],
  [[-3, 3], [20, 3], [37.5, 15], [37.5, 22]],
  [[-15, 7], [-15, 20]],
  [[-27, 0], [-44, 0], [-52, 8], [-52, 22], [-60, 22]],
  [[-27, -10], [-48, -10], [-55, -17], [-55, -33]],
  [[-11, -17], [-11, -30], [8, -30], [38, -30], [38, -23]],
  [[38, -13], [38, -2], [50, 10], [50, 22]],
];
const PADS: V2[] = [[32.5, 22], [37.5, 22], [42.5, 22], [47.5, 22]];
const VIAS: V2[] = [[-55, -33], [8, -30], [-52, 8], [50, 10], [20, 0], [-44, 0]];

function lengthOf(path: V2[]): number {
  let l = 0;
  for (let i = 1; i < path.length; i++) l += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return l;
}
function along(path: V2[], t: number): V2 {
  let rest = t * lengthOf(path);
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i];
    const seg = Math.hypot(bx - ax, by - ay);
    if (rest <= seg) return [ax + ((bx - ax) * rest) / seg, ay + ((by - ay) * rest) / seg];
    rest -= seg;
  }
  return path[path.length - 1];
}

export function startTeardown(root: HTMLElement, still: boolean) {
  const canvas = root.querySelector('canvas')!;
  const label = root.querySelector<HTMLElement>('[data-coord]');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0, scale = 1, cx = 0, cy = 0;
  let yaw = -0.62, pitch = 0.6, yawV = 0, pitchV = 0;
  let tiltX = 0, tiltTarget = 0;
  let e = still ? 1 : 0, eV = 0, eTarget = still ? 1 : 0;
  let dragging = false, dragId = 0, moved = 0, lastX = 0, lastY = 0, lastTouch = performance.now();
  let onScreen = true, raf = 0, t0 = performance.now();
  const clock = stepClock();
  const pulses = TRACES.flatMap((path, i) => [0, 0.5].map((o) => ({ path, t: (o + i * 0.13) % 1, v: 0.0016 + ((i * 37) % 10) * 0.00025 })));

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min((w * 0.56) / 150, h / 235);
    cx = w * 0.42;
    cy = h * 0.52;
    if (still) draw(performance.now());
  }

  function project(x: number, y: number, z: number): Pt {
    const yw = yaw + tiltX;
    const c = Math.cos(yw), s = Math.sin(yw);
    const x1 = x * c - y * s, y1 = x * s + y * c;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const depth = y1 * cp - z * sp;
    const up = y1 * sp + z * cp;
    const k = 520 / (520 + depth);
    return { x: cx + x1 * scale * k, y: cy - (up - (4 + 34 * e)) * scale * k, d: depth, k };
  }

  const zOf = (s: Slab) => s.z0 + (s.z1 - s.z0) * e;

  function poly(pts: Pt[], fill: string | null, stroke: string | null, lw = 1) {
    ctx!.beginPath();
    pts.forEach((p, i) => (i ? ctx!.lineTo(p.x, p.y) : ctx!.moveTo(p.x, p.y)));
    ctx!.closePath();
    if (fill) { ctx!.fillStyle = fill; ctx!.fill(); }
    if (stroke) { ctx!.strokeStyle = stroke; ctx!.lineWidth = lw; ctx!.stroke(); }
  }

  function line(a: Pt, b: Pt, stroke: string, lw = 1) {
    ctx!.beginPath();
    ctx!.moveTo(a.x, a.y);
    ctx!.lineTo(b.x, b.y);
    ctx!.strokeStyle = stroke;
    ctx!.lineWidth = lw;
    ctx!.stroke();
  }

  function slabCorners(s: Slab) {
    const z = zOf(s), x0 = s.x - s.w / 2, x1 = s.x + s.w / 2, y0 = s.y - s.d / 2, y1 = s.y + s.d / 2;
    return [
      project(x0, y0, z), project(x1, y0, z), project(x1, y1, z), project(x0, y1, z),
      project(x0, y0, z + s.h), project(x1, y0, z + s.h), project(x1, y1, z + s.h), project(x0, y1, z + s.h),
    ];
  }

  function drawSlab(s: Slab, alpha: number) {
    if (alpha <= 0.01) return;
    const c = slabCorners(s);
    const faces = [
      [0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7],
    ].map((f) => ({ f, d: f.reduce((a, i) => a + c[i].d, 0) / 4 }));
    faces.sort((a, b) => b.d - a.d);
    const isCover = s.id === 'cover' || s.id === 'base';
    const fillA = isCover ? (0.92 - 0.62 * e) * alpha : 0.96 * alpha;
    for (const { f } of faces) {
      const shade = f[0] === 4 && f[1] === 5 ? 1 : 0.7;
      poly(f.map((i) => c[i]), `rgba(${s.fill},${fillA * shade})`, `rgba(${s.edge},${0.75 * alpha})`, 1);
    }
  }

  function pcbDetail(time: number) {
    const z = zOf(SLABS[1]) + 2;
    const P = (v: V2) => project(v[0], v[1], z);
    // Ground-pour dots.
    ctx!.fillStyle = `rgba(${STONE},0.18)`;
    for (let x = -54; x <= 54; x += 6) for (let y = -34; y <= 34; y += 6) {
      const p = project(x, y, z);
      ctx!.fillRect(p.x - 0.6, p.y - 0.6, 1.2, 1.2);
    }
    // Footprints under the chips, visible once they lift.
    for (const id of ['soc', 'flash']) {
      const s = SLABS.find((q) => q.id === id)!;
      const x0 = s.x - s.w / 2 - 1.5, x1 = s.x + s.w / 2 + 1.5, y0 = s.y - s.d / 2 - 1.5, y1 = s.y + s.d / 2 + 1.5;
      poly([P([x0, y0]), P([x1, y0]), P([x1, y1]), P([x0, y1])], null, `rgba(${SIGNAL},${0.25 + 0.4 * e})`, 1);
      const n = id === 'soc' ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        if (id === 'soc') {
          for (const [a, b] of [[[x0, y0 + t * (y1 - y0)], [x0 + 2, y0 + t * (y1 - y0)]], [[x1, y0 + t * (y1 - y0)], [x1 - 2, y0 + t * (y1 - y0)]], [[x0 + t * (x1 - x0), y0], [x0 + t * (x1 - x0), y0 + 2]], [[x0 + t * (x1 - x0), y1], [x0 + t * (x1 - x0), y1 - 2]]] as [V2, V2][]) line(P(a), P(b), `rgba(${SIGNAL},${0.3 + 0.5 * e})`, 1.4);
        } else {
          for (const [a, b] of [[[x0 + t * (x1 - x0), y0 - 2], [x0 + t * (x1 - x0), y0 + 1]], [[x0 + t * (x1 - x0), y1 + 2], [x0 + t * (x1 - x0), y1 - 1]]] as [V2, V2][]) line(P(a), P(b), `rgba(${SIGNAL},${0.3 + 0.5 * e})`, 1.4);
        }
      }
    }
    // Traces.
    for (const path of TRACES) {
      ctx!.beginPath();
      path.forEach((v, i) => { const p = P(v); i ? ctx!.lineTo(p.x, p.y) : ctx!.moveTo(p.x, p.y); });
      ctx!.strokeStyle = `rgba(${SIGNAL},0.42)`;
      ctx!.lineWidth = 1.3;
      ctx!.stroke();
    }
    for (const v of VIAS) {
      const p = P(v);
      ctx!.beginPath(); ctx!.arc(p.x, p.y, 2.1 * p.k * scale * 0.5, 0, Math.PI * 2);
      ctx!.strokeStyle = `rgba(${SIGNAL},0.7)`; ctx!.lineWidth = 1; ctx!.stroke();
    }
    // UART header pads and crystal.
    for (const v of PADS) {
      const a = P([v[0] - 1.6, v[1] - 1.6]), b = P([v[0] + 1.6, v[1] - 1.6]), c = P([v[0] + 1.6, v[1] + 1.6]), d = P([v[0] - 1.6, v[1] + 1.6]);
      poly([a, b, c, d], `rgba(${SIGNAL},0.85)`, null);
    }
    const xt = [P([-19, 20]), P([-11, 20]), P([-11, 25]), P([-19, 25])];
    poly(xt, `rgba(${BONE},0.08)`, `rgba(${BONE},0.5)`);
    // USB connector at the edge.
    poly([P([-60, 17]), P([-52, 17]), P([-52, 27]), P([-60, 27])], `rgba(${BONE},0.08)`, `rgba(${BONE},0.55)`);
    // Signals.
    for (const s of pulses) {
      const [x, y] = along(s.path, s.t);
      const p = P([x, y]);
      const g = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, 7);
      g.addColorStop(0, `rgba(${SIGNAL},0.9)`);
      g.addColorStop(1, `rgba(${SIGNAL},0)`);
      ctx!.fillStyle = g;
      ctx!.fillRect(p.x - 7, p.y - 7, 14, 14);
      ctx!.fillStyle = `rgba(${BONE},0.95)`;
      ctx!.fillRect(p.x - 1, p.y - 1, 2, 2);
    }
    void time;
  }

  function dieDetail(time: number) {
    const s = SLABS.find((q) => q.id === 'die')!;
    const z = zOf(s) + s.h;
    const a = Math.min(1, e * 1.4);
    const n = 6, x0 = s.x - s.w / 2 + 1, y0 = s.y - s.d / 2 + 1, cell = (s.w - 2) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const lit = 0.25 + 0.75 * Math.max(0, Math.sin(time / 380 + i * 1.7 + j * 2.3));
      const p = [project(x0 + i * cell + 0.3, y0 + j * cell + 0.3, z), project(x0 + (i + 1) * cell - 0.3, y0 + j * cell + 0.3, z), project(x0 + (i + 1) * cell - 0.3, y0 + (j + 1) * cell - 0.3, z), project(x0 + i * cell + 0.3, y0 + (j + 1) * cell - 0.3, z)];
      poly(p, `rgba(${SIGNAL},${a * 0.8 * lit})`, null);
    }
  }

  function chipMarks(id: string) {
    const s = SLABS.find((q) => q.id === id)!;
    const z = zOf(s) + s.h;
    const p = project(s.x - s.w / 2 + 2.5, s.y - s.d / 2 + 2.5, z);
    ctx!.beginPath(); ctx!.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
    ctx!.fillStyle = `rgba(${BONE},0.6)`; ctx!.fill();
  }

  function firmware() {
    const a = Math.max(0, (e - 0.35) / 0.65);
    if (a <= 0.01) return;
    const z = 2 + (FIRMWARE.z1 - 2) * e;
    const { w: fw, d: fd, rows } = FIRMWARE;
    const x = 30 + (FIRMWARE.x - 30) * e, y = -18 + (FIRMWARE.y + 18) * e;
    const corners = [project(x - fw / 2, y - fd / 2, z), project(x + fw / 2, y - fd / 2, z), project(x + fw / 2, y + fd / 2, z), project(x - fw / 2, y + fd / 2, z)];
    poly(corners, `rgba(${SIGNAL},${0.05 * a})`, `rgba(${SIGNAL},${0.45 * a})`);
    ctx!.textAlign = 'center';
    ctx!.textBaseline = 'middle';
    rows.forEach((row, i) => {
      const p = project(x, y + fd / 2 - ((i + 0.5) * fd) / rows.length, z);
      ctx!.font = `500 ${Math.max(7, 2.6 * scale * p.k)}px "IBM Plex Mono", monospace`;
      ctx!.fillStyle = `rgba(${i === 0 ? SIGNAL : BONE},${0.85 * a})`;
      ctx!.fillText(row, p.x, p.y);
    });
  }

  function labels() {
    const a = Math.max(0, (e - 0.55) / 0.45);
    if (a <= 0.01) return;
    const items: { text: string; ax: number; ay: number; d: number }[] = [];
    const anchor = (pts: Pt[]) => pts.reduce((m, p) => (p.x > m.x ? p : m));
    for (const s of SLABS) {
      const c = slabCorners(s).slice(4);
      const p = anchor(c);
      items.push({ text: s.label, ax: p.x, ay: p.y, d: zOf(s) });
    }
    const fz = 2 + (FIRMWARE.z1 - 2) * e;
    const fx = 30 + (FIRMWARE.x - 30) * e, fy = -18 + (FIRMWARE.y + 18) * e;
    const fp = anchor([project(fx + FIRMWARE.w / 2, fy - FIRMWARE.d / 2, fz), project(fx + FIRMWARE.w / 2, fy + FIRMWARE.d / 2, fz)]);
    items.push({ text: 'Firmware', ax: fp.x, ay: fp.y, d: fz });
    items.sort((p, q) => q.d - p.d);
    items.sort((p, q) => p.ay - q.ay);
    const gap = Math.max(16, h * 0.045);
    let prev = -1e9;
    const lx = Math.min(w - 8, Math.max(...items.map((i) => i.ax)) + 18);
    ctx!.font = `500 ${Math.max(9, Math.min(11, w / 52))}px "IBM Plex Mono", monospace`;
    ctx!.textAlign = 'right';
    ctx!.textBaseline = 'middle';
    items.forEach((it, i) => {
      const ly = Math.max(it.ay, prev + gap);
      prev = ly;
      const tx = w - 4;
      ctx!.strokeStyle = `rgba(${STONE},${0.55 * a})`;
      ctx!.lineWidth = 1;
      ctx!.beginPath();
      ctx!.moveTo(it.ax + 3, it.ay);
      ctx!.lineTo(lx - 6, ly);
      ctx!.lineTo(tx - ctx!.measureText(it.text.toUpperCase()).width - 30, ly);
      ctx!.stroke();
      ctx!.beginPath(); ctx!.arc(it.ax + 3, it.ay, 2, 0, Math.PI * 2);
      ctx!.fillStyle = `rgba(${SIGNAL},${a})`; ctx!.fill();
      ctx!.fillStyle = `rgba(${SIGNAL},${a})`;
      ctx!.fillText(String(i + 1).padStart(2, '0'), tx - ctx!.measureText(it.text.toUpperCase()).width - 10, ly);
      ctx!.fillStyle = `rgba(${BONE},${0.9 * a})`;
      ctx!.fillText(it.text.toUpperCase(), tx, ly);
    });
  }

  function draw(time: number) {
    ctx!.clearRect(0, 0, w, h);
    const order = [...SLABS].sort((a, b) => zOf(a) + a.h / 2 - (zOf(b) + b.h / 2));
    for (const s of order) {
      const alpha = s.fade ? Math.min(1, e * 1.6) : 1;
      drawSlab(s, alpha);
      if (s.id === 'pcb') pcbDetail(time);
      if (s.id === 'soc' || s.id === 'flash') chipMarks(s.id);
      if (s.id === 'die') dieDetail(time);
      if (s.id === 'flash') firmware();
    }
    labels();
  }

  const active = () => onScreen && !document.hidden;

  // Advances the animation by 1/60 second.
  function step(now: number) {
    // Explode spring, with a little overshoot.
    eV = (eV + (eTarget - e) * 0.045) * 0.84;
    e = Math.max(-0.05, e + eV);
    // Spin with inertia, drift when nobody is touching it.
    if (!dragging) {
      yaw += yawV;
      pitch += pitchV;
      yawV *= 0.95;
      pitchV *= 0.9;
      if (now - lastTouch > 2500) yaw += 0.0016;
    }
    tiltX += (tiltTarget - tiltX) * 0.06;
    for (const p of pulses) p.t = (p.t + p.v) % 1;
  }

  function frame(now: number) {
    raf = 0;
    if (!active()) return;
    for (let due = clock.steps(now); due > 0; due--) step(now);
    // Every frame, not every step: a drag can move the pitch between steps.
    pitch = Math.min(0.85, Math.max(0.42, pitch));
    draw(now);
    raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (!active() || still) return;
    clock.restart();
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function setLabel() {
    if (label) label.textContent = eTarget > 0.5 ? 'TEARDOWN · DRAG TO ROTATE · TAP TO CLOSE' : 'TEARDOWN · TAP TO OPEN';
  }

  new ResizeObserver(resize).observe(canvas);
  root.classList.add('is-live');
  resize();

  // Nothing to drag or tap: keep the page's own caption, and don't show the grab cursor.
  if (still) {
    canvas.style.cursor = 'default';
    draw(performance.now());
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
  let reopen = 0; // the timer that opens the device again after a tap closes it
  const end = (ev: PointerEvent) => {
    if (!dragging || ignored(ev)) return;
    release(); lastTouch = performance.now();
    if (moved >= 6) return;
    eTarget = eTarget > 0.5 ? 0 : 1;
    setLabel();
    // Only the latest close decides when the device opens again.
    window.clearTimeout(reopen);
    if (eTarget === 0) reopen = window.setTimeout(() => { if (eTarget === 0) { eTarget = 1; setLabel(); } }, 1800);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', (ev) => { if (dragging && !ignored(ev)) release(); });
  canvas.addEventListener('pointerleave', (ev) => { if (!ignored(ev)) tiltTarget = 0; });

  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);

  // Arrive closed, then burst open.
  window.setTimeout(() => { eTarget = 1; setLabel(); }, 650);
  setLabel();
  t0 = performance.now();
  void t0;
  wake();
}
