// The Contact hero: four ways in. Four nodes (press, security, privacy, learner support) sit on
// a board around a hub with an antenna. Messages arc in from the nodes; each one that lands
// sends a ring across the board, and the hub answers back. Tap to ping every node at once;
// drag to spin.

// Node runs this file directly in the tests, so the import needs its extension.
import { BONE, MONO, runStage, SIGNAL, STONE, type Stage } from './stage.ts';

const NODES = [
  { name: 'PRESS', x: -58, y: -44 },
  { name: 'SECURITY', x: 58, y: -44 },
  { name: 'PRIVACY', x: 58, y: 44 },
  { name: 'LEARNERS', x: -58, y: 44 },
];
const HUB = { w: 22, d: 22, h: 4 };
const MAST = 26;

type Packet = { from: number; out: boolean; t: number; v: number };
type Ring = { r: number; a: number; max: number };

let packets: Packet[] = [];
let rings: Ring[] = [];
let blink = NODES.map(() => 0);
let received = 0, nextSend = 0;

function arc(i: number, t: number, out: boolean): [number, number, number] {
  const n = NODES[i];
  const u = out ? 1 - t : t; // u runs node (0) → hub (1)
  const x = n.x * (1 - u), y = n.y * (1 - u);
  return [x, y, 4 + Math.sin(u * Math.PI) * 34];
}

function slab(s: Stage, x: number, y: number, w: number, d: number, h: number, fill: string, edge: string) {
  const P = s.project;
  const c = [
    P(x - w / 2, y - d / 2, 0), P(x + w / 2, y - d / 2, 0), P(x + w / 2, y + d / 2, 0), P(x - w / 2, y + d / 2, 0),
    P(x - w / 2, y - d / 2, h), P(x + w / 2, y - d / 2, h), P(x + w / 2, y + d / 2, h), P(x - w / 2, y + d / 2, h),
  ];
  const faces = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]
    .map((f) => ({ f, d: f.reduce((m, i) => m + c[i].d, 0) / 4 }))
    .sort((p, q) => q.d - p.d);
  for (const { f } of faces) s.poly(f.map((i) => c[i]), fill, edge);
}

function draw(s: Stage) {
  const { ctx, project: P } = s;
  // The board: dotted ground and a frame.
  ctx.fillStyle = `rgba(${STONE},0.22)`;
  for (let x = -78; x <= 78; x += 8) for (let y = -60; y <= 60; y += 8) {
    const p = P(x, y, 0);
    ctx.fillRect(p.x - 0.6, p.y - 0.6, 1.2, 1.2);
  }
  s.poly([P(-82, -64, 0), P(82, -64, 0), P(82, 64, 0), P(-82, 64, 0)], null, `rgba(${STONE},0.3)`);
  // Rings across the board.
  for (const r of rings) {
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const p = P(Math.cos(a) * r.r, Math.sin(a) * r.r, 0);
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    }
    ctx.strokeStyle = `rgba(${SIGNAL},${r.a})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  // Traces from each node to the hub, flat on the board.
  for (const n of NODES) s.line(P(n.x, n.y, 0.2), P(0, 0, 0.2), `rgba(${SIGNAL},0.22)`, 1);
  // Draw far things first: nodes and hub sorted by depth.
  const items = [
    ...NODES.map((n, i) => ({ d: P(n.x, n.y, 0).d, draw: () => node(s, i) })),
    { d: P(0, 0, 0).d, draw: () => hub(s) },
  ].sort((p, q) => q.d - p.d);
  for (const it of items) it.draw();
  // Packets with short tails.
  for (const k of packets) {
    const rgb = k.out ? BONE : SIGNAL;
    for (let j = 6; j >= 0; j--) {
      const t = k.t - j * 0.018;
      if (t < 0) continue;
      const [x, y, z] = arc(k.from, t, k.out);
      const p = P(x, y, z);
      ctx.fillStyle = `rgba(${rgb},${0.7 * (1 - j / 7)})`;
      ctx.fillRect(p.x - 1.2, p.y - 1.2, 2.4, 2.4);
    }
    const [x, y, z] = arc(k.from, k.t, k.out);
    s.glow(P(x, y, z), 9, rgb, 0.85);
  }
  // Readout.
  const fs = Math.max(9, Math.min(11, s.w / 50));
  ctx.font = `500 ${fs}px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = `rgba(${STONE},0.9)`;
  ctx.fillText('RECEIVED', 6, 6);
  ctx.fillStyle = `rgba(${BONE},0.95)`;
  ctx.fillText(String(received).padStart(4, '0'), 6 + fs * 6.5, 6);
}

function node(s: Stage, i: number) {
  const n = NODES[i], b = blink[i];
  slab(s, n.x, n.y, 12, 12, 3, `rgba(22,22,22,0.95)`, `rgba(${b > 0.05 ? SIGNAL : STONE},${0.6 + 0.4 * b})`);
  const top = s.project(n.x, n.y, 3);
  s.glow(top, 10 + 8 * b, SIGNAL, 0.25 + 0.6 * b);
  const p = s.project(n.x, n.y, 12);
  const { ctx } = s;
  ctx.font = `500 ${Math.max(8, Math.min(11, s.w / 52))}px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = `rgba(${SIGNAL},0.95)`;
  ctx.fillText(String(i + 1).padStart(2, '0'), p.x, p.y - 13);
  ctx.fillStyle = `rgba(${BONE},${0.75 + 0.25 * b})`;
  ctx.fillText(n.name, p.x, p.y);
}

function hub(s: Stage) {
  const P = s.project;
  slab(s, 0, 0, HUB.w, HUB.d, HUB.h, 'rgba(28,26,24,0.96)', `rgba(${SIGNAL},0.8)`);
  // A die mark on top, and the antenna.
  s.poly([P(-5, -5, HUB.h), P(5, -5, HUB.h), P(5, 5, HUB.h), P(-5, 5, HUB.h)], `rgba(${SIGNAL},0.5)`, null);
  s.line(P(0, 0, HUB.h), P(0, 0, MAST), `rgba(${BONE},0.8)`, 1.4);
  const tip = P(0, 0, MAST);
  s.glow(tip, 12, SIGNAL, 0.7);
  s.ctx.fillStyle = `rgba(${BONE},1)`;
  s.ctx.fillRect(tip.x - 1.5, tip.y - 1.5, 3, 3);
}

function send(i: number, out = false) {
  packets.push({ from: i, out, t: 0, v: 0.009 + Math.random() * 0.004 });
}

export function startSignal(root: HTMLElement, still: boolean) {
  if (still) {
    packets = [{ from: 0, out: false, t: 0.45, v: 0 }, { from: 2, out: true, t: 0.6, v: 0 }];
    rings = [{ r: 30, a: 0.5, max: 100 }, { r: 62, a: 0.25, max: 100 }];
    received = 128;
  }
  runStage(root, still, {
    yaw: -0.55,
    pitch: 0.72,
    pitchMin: 0.35,
    pitchMax: 1.2,
    span: [235, 190],
    centre: [0.5, 0.58],
    drift: 0.0018,
    update(now) {
      if (now > nextSend) {
        send(Math.floor(Math.random() * NODES.length));
        nextSend = now + 700 + Math.random() * 900;
      }
      for (const k of packets) k.t += k.v;
      for (const k of packets.filter((p) => p.t >= 1)) {
        if (k.out) blink[k.from] = 1;
        else {
          received++;
          rings.push({ r: 4, a: 0.7, max: 95 });
          blink[k.from] = 0.5;
          window.setTimeout(() => send(k.from, true), 160);
        }
      }
      packets = packets.filter((p) => p.t < 1);
      for (const r of rings) { r.r += 0.9; r.a = 0.7 * (1 - r.r / r.max); }
      rings = rings.filter((r) => r.r < r.max);
      blink = blink.map((b) => b * 0.94);
    },
    draw,
    tap() {
      rings.push({ r: 4, a: 0.9, max: 130 });
      window.setTimeout(() => rings.push({ r: 4, a: 0.9, max: 130 }), 220);
      NODES.forEach((_, i) => window.setTimeout(() => send(i, true), i * 60));
    },
    label: () => 'FOUR WAYS IN · DRAG TO ROTATE · TAP TO PING',
  });
}
