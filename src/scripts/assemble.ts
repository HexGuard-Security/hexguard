// The About hero: the HexGuard mark built from a few hundred small blocks. They start scattered
// and grey, fly in on a swirl, and turn Signal as each one locks into place: lots of small
// pieces making something you can understand. A light scan runs across the finished mark.
// Tap to scatter it and watch it rebuild; drag to spin.

// Node runs this file directly in the tests, so the import needs its extension.
import { BONE, MONO, runStage, SIGNAL, STONE, type Pt, type Stage } from './stage.ts';

// The mark's outline, from hexguard-mark-signal.svg (a 100-wide box).
const MARK: [number, number][] = [[4, 50], [27, 10.2], [41, 10.2], [41, 44], [59, 44], [59, 10.2], [73, 10.2], [96, 50], [73, 89.8], [59, 89.8], [59, 56], [41, 56], [41, 89.8], [27, 89.8]];
const CELL = 4.6, SIZE = 4.1;

function inside(x: number, y: number) {
  let c = false;
  for (let i = 0, j = MARK.length - 1; i < MARK.length; j = i++) {
    const [xi, yi] = MARK[i], [xj, yj] = MARK[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

type Block = { hx: number; hy: number; hz: number; sx: number; sy: number; sz: number; delay: number; spin: number; px: number; py: number; pz: number; t: number };

const BLOCKS: Block[] = [];
for (let gx = 4 + CELL / 2; gx < 96; gx += CELL) {
  for (let gy = 10.2 + CELL / 2; gy < 89.8; gy += CELL) {
    if (!inside(gx, gy)) continue;
    for (const hy of [-CELL / 2, CELL / 2]) {
      const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 40;
      BLOCKS.push({
        hx: gx - 50, hy, hz: 50 - gy,
        sx: Math.cos(a) * r, sy: Math.sin(a) * r * 0.6, sz: (Math.random() - 0.5) * 110,
        delay: (gx / 100) * 0.45 + Math.random() * 0.25,
        spin: (Math.random() - 0.5) * 3,
        px: 0, py: 0, pz: 0, t: 0,
      });
    }
  }
}

const FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [3, 0, 4, 7]];
// Face shading: top, bottom, front, back, right, left. Front and back carry the mark.
const SHADE = [0.78, 0.5, 1, 1, 0.62, 0.62];

let a = 0, aV = 0, aTarget = 0, scan = -80;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

function place(still: boolean) {
  for (const b of BLOCKS) {
    const t = still ? 1 : ease(Math.max(0, Math.min(1, (a * 1.7 - b.delay) / 0.9)));
    b.t = t;
    const r = (1 - t) * b.spin;
    const c = Math.cos(r), s = Math.sin(r);
    const ox = (b.sx - b.hx) * (1 - t), oy = (b.sy - b.hy) * (1 - t);
    b.px = b.hx + ox * c - oy * s;
    b.py = b.hy + ox * s + oy * c;
    b.pz = b.hz + (b.sz - b.hz) * (1 - t);
  }
}

function drawBlock(s: Stage, b: Block) {
  const h = SIZE / 2, { px: x, py: y, pz: z } = b;
  const c: Pt[] = [
    s.project(x - h, y - h, z + h), s.project(x + h, y - h, z + h), s.project(x + h, y + h, z + h), s.project(x - h, y + h, z + h),
    s.project(x - h, y - h, z - h), s.project(x + h, y - h, z - h), s.project(x + h, y + h, z - h), s.project(x - h, y + h, z - h),
  ];
  const lit = b.t > 0.98 ? Math.max(0, 1 - Math.abs(b.hx - scan) / 9) : 0;
  const rgb = b.t > 0.98 ? SIGNAL : b.t > 0.6 ? BONE : STONE;
  const alpha = 0.35 + 0.65 * b.t;
  const mid = c.reduce((m, p) => m + p.d, 0) / 8;
  FACES.forEach((f, i) => {
    // A face is visible when its centre is nearer the viewer than the block's centre.
    if (f.reduce((m, j) => m + c[j].d, 0) / 4 >= mid - 1e-6) return;
    const shade = Math.min(1, SHADE[i] + lit * 0.6);
    const fill = lit > 0.02 && i >= 2 && i <= 3 ? `rgba(${BONE},${alpha * (0.25 + 0.75 * lit)})` : `rgba(${rgb},${alpha * shade})`;
    s.poly(f.map((j) => c[j]), fill, `rgba(0,0,0,${0.45 * alpha})`, 0.6);
  });
}

function draw(s: Stage) {
  const { ctx, project: P } = s;
  // A soft shadow on the floor, tightening as the mark assembles.
  const g = P(0, 0, -52);
  const rad = (60 + (1 - a) * 40) * s.scale * g.k;
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(1, 0.28);
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
  grad.addColorStop(0, `rgba(${SIGNAL},${0.18 * a})`);
  grad.addColorStop(1, `rgba(${SIGNAL},0)`);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Blocks, far to near.
  const order = BLOCKS.map((b) => ({ b, d: P(b.px, b.py, b.pz).d })).sort((p, q) => q.d - p.d);
  for (const { b } of order) drawBlock(s, b);
  // Count of blocks in place.
  const placed = BLOCKS.filter((b) => b.t > 0.98).length;
  const fs = Math.max(9, Math.min(11, s.w / 50));
  ctx.font = `500 ${fs}px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = `rgba(${STONE},0.9)`;
  ctx.fillText('BLOCKS', 6, 6);
  ctx.fillStyle = `rgba(${BONE},0.95)`;
  ctx.fillText(`${String(placed).padStart(3, '0')} / ${BLOCKS.length}`, 6 + fs * 5.5, 6);
}

export function startAssemble(root: HTMLElement, still: boolean) {
  if (still) { a = 1; aTarget = 1; }
  place(still);
  let reassemble = 0;
  runStage(root, still, {
    yaw: -0.5,
    pitch: 0.18,
    pitchMin: -0.35,
    pitchMax: 0.7,
    span: [170, 175],
    centre: [0.5, 0.5],
    drift: 0.004,
    update(now) {
      aV = (aV + (aTarget - a) * 0.02) * 0.86;
      a = Math.max(0, Math.min(1.08, a + aV));
      scan += 1.1;
      if (scan > 140) scan = -140;
      if (reassemble && now > reassemble) { aTarget = 1; reassemble = 0; }
      place(false);
    },
    draw,
    tap() {
      if (aTarget > 0.5) { aTarget = 0; reassemble = performance.now() + 1400; } else { aTarget = 1; reassemble = 0; }
    },
    label: () => (aTarget > 0.5 && a > 0.95 ? 'SINCE 2020 · DRAG TO ROTATE · TAP TO SCATTER' : 'ASSEMBLING · DRAG TO ROTATE'),
  });
  if (!still) window.setTimeout(() => { aTarget = 1; }, 450);
}
