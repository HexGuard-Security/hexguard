// The Research hero: a fault-injection capture, drawn as four scope channels standing in 3D
// (clock, trigger, the target's supply rail and its UART output). A cursor sweeps the capture;
// where it crosses the glitch, the supply rail dips, the scene flashes and the UART output
// changes. Every sweep tries a new offset and width, and now and then one lands. Tap to fire
// a glitch straight away; drag to spin.

// Node runs this file directly in the tests, so the import needs its extension.
import { BONE, MONO, runStage, SIGNAL, STONE, type Pt, type Stage } from './stage.ts';

const X0 = -70, X1 = 70;
const STEP = 0.7;

type Channel = { name: string; y: number; rgb: string; f: (x: number) => number };

let gx = 6, gw = 5, hit = false, sweep = 0, cursor = X0, flash = 0;
let tries = 1, hits = 0;
let sparks: { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number }[] = [];

// UART frames, 7 units a bit: start bit, eight data bits, stop bit. The glitch changes the
// response from a refusal to a hit.
const BYTES_OK = [0x4e, 0x4f]; // "NO"
const BYTES_HIT = [0x4f, 0x4b]; // "OK"
function uart(x: number): number {
  const bytes = hit && x > gx ? BYTES_HIT : BYTES_OK;
  const start = -64, bit = 6;
  for (let b = 0; b < bytes.length; b++) {
    const s = start + b * (bit * 11) + 3;
    const i = Math.floor((x - s) / bit);
    if (i < 0 || i > 9) continue;
    if (i === 0) return 0;
    if (i === 9) return 7;
    return (bytes[b] >> (i - 1)) & 1 ? 7 : 0;
  }
  return 7;
}

const CHANNELS: Channel[] = [
  { name: 'CLK', y: -33, rgb: STONE, f: (x) => (Math.floor((x - X0) / 3) % 2 ? 6 : 0) },
  { name: 'TRIG', y: -11, rgb: BONE, f: (x) => (x > gx - 14 && x < gx - 4 ? 8 : 0) },
  {
    name: 'VCC',
    y: 11,
    rgb: SIGNAL,
    f: (x) => {
      if (x >= gx && x <= gx + gw) return 1.5;
      if (x > gx + gw) { const t = x - gx - gw; return 11 + 4.5 * Math.exp(-t / 4) * Math.sin(t * 1.5); }
      return 11;
    },
  },
  { name: 'UART TX', y: 33, rgb: BONE, f: uart },
];

function newSweep(force = false) {
  sweep++;
  tries++;
  gx = -20 + Math.random() * 40;
  gw = 2 + Math.random() * 6;
  hit = force ? Math.random() < 0.6 : Math.random() < 0.3;
  cursor = X0;
}

function drawChannel(s: Stage, c: Channel, upTo: number) {
  const { project: P, ctx } = s;
  const lane = c.y, base = 0;
  // Lane floor.
  s.poly([P(X0, lane - 7, base), P(X1, lane - 7, base), P(X1, lane + 7, base), P(X0, lane + 7, base)], `rgba(${BONE},0.025)`, `rgba(${STONE},0.18)`);
  // The trace: bright up to the cursor, faint after it (the last sweep, fading).
  const pts: Pt[] = [];
  for (let x = X0; x <= X1; x += STEP) pts.push(P(x, lane, base + c.f(x)));
  const split = Math.max(1, Math.min(pts.length, Math.round((upTo - X0) / STEP) + 1));
  // Curtain under the live part.
  const curtain = [...pts.slice(0, split), P(X0 + (split - 1) * STEP, lane, base), P(X0, lane, base)];
  s.poly(curtain, `rgba(${c.rgb},0.07)`);
  ctx.lineJoin = 'round';
  for (const [from, to, a, lw] of [[0, split, 0.95, 1.6], [split - 1, pts.length, 0.22, 1]] as const) {
    ctx.beginPath();
    for (let i = from; i < to; i++) (i === from ? ctx.moveTo(pts[i].x, pts[i].y) : ctx.lineTo(pts[i].x, pts[i].y));
    ctx.strokeStyle = `rgba(${c.rgb},${a})`;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
  // Channel name at the start of the lane.
  const p = P(X0 - 3, lane, base + 2);
  ctx.font = `500 ${Math.max(8, Math.min(11, s.w / 54))}px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgba(${c.rgb === STONE ? BONE : c.rgb},0.85)`;
  ctx.fillText(c.name, p.x, p.y);
}

function draw(s: Stage, now: number) {
  const { project: P, ctx } = s;
  // Graticule on the floor.
  for (let x = X0; x <= X1; x += 14) s.line(P(x, -42, 0), P(x, 42, 0), `rgba(${STONE},0.12)`);
  // Channels back to front.
  const order = [...CHANNELS].sort((a, b) => P(0, b.y, 0).d - P(0, a.y, 0).d);
  // The glitch window: a plane through every lane.
  const win = (alpha: number) => s.poly([P(gx, -42, 0), P(gx + gw, -42, 0), P(gx + gw, 42, 0), P(gx, 42, 0)], `rgba(${SIGNAL},${alpha})`, `rgba(${SIGNAL},${alpha * 3})`);
  win(0.05 + flash * 0.25);
  for (const c of order) drawChannel(s, c, cursor);
  if (flash > 0.01) {
    s.poly([P(gx, -42, 0), P(gx, 42, 0), P(gx, 42, 22), P(gx, -42, 22)], `rgba(${SIGNAL},${flash * 0.22})`, `rgba(${SIGNAL},${flash * 0.8})`);
  }
  // Cursor.
  const top = P(cursor, -42, 18), bottom = P(cursor, 42, 18);
  s.line(P(cursor, -42, 0), top, `rgba(${BONE},0.35)`);
  s.line(P(cursor, 42, 0), bottom, `rgba(${BONE},0.35)`);
  s.line(top, bottom, `rgba(${BONE},0.5)`);
  for (const c of CHANNELS) {
    const p = P(cursor, c.y, c.f(cursor));
    s.glow(p, 8, c.rgb === STONE ? BONE : c.rgb, 0.8);
  }
  // Sparks off the supply rail.
  for (const k of sparks) {
    const p = P(k.x, k.y, k.z);
    ctx.fillStyle = `rgba(${k.life > 0.5 ? BONE : SIGNAL},${Math.min(1, k.life * 1.5)})`;
    ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
  }
  // Readout.
  const fs = Math.max(9, Math.min(11, s.w / 50));
  ctx.font = `500 ${fs}px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const rows: [string, string][] = [
    ['OFFSET', `${(1000 + (gx + 20) * 31).toFixed(0)} NS`],
    ['WIDTH', `${(gw * 9).toFixed(0)} NS`],
    ['TRY', `${String(tries).padStart(4, '0')}`],
    ['HITS', `${hits}`],
  ];
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = `rgba(${STONE},0.9)`;
    ctx.fillText(k, 6, 6 + i * fs * 1.6);
    ctx.fillStyle = `rgba(${BONE},0.95)`;
    ctx.fillText(v, 6 + fs * 5.5, 6 + i * fs * 1.6);
  });
  const passed = cursor > gx + gw;
  const result = !passed ? 'ARMED' : hit ? 'CHECK SKIPPED' : 'NO EFFECT';
  ctx.fillStyle = passed && hit ? `rgba(${SIGNAL},1)` : `rgba(${STONE},0.9)`;
  ctx.fillText(`> ${result}`, 6, 6 + rows.length * fs * 1.6 + 4);
  void now;
}

export function startGlitch(root: HTMLElement, still: boolean) {
  if (still) { hit = true; hits = 1; cursor = X1; }
  runStage(root, still, {
    yaw: -0.38,
    pitch: 0.62,
    pitchMin: 0.25,
    pitchMax: 1.05,
    span: [205, 170],
    centre: [0.52, 0.56],
    drift: 0,
    update() {
      const before = cursor;
      cursor += 0.55;
      if (before < gx && cursor >= gx) {
        flash = 1;
        for (let i = 0; i < 26; i++) {
          sparks.push({ x: gx, y: 11, z: 6, vx: (Math.random() - 0.3) * 1.2, vy: (Math.random() - 0.5) * 1.2, vz: Math.random() * 1.6, life: 1 });
        }
      }
      // Count a hit only as the result line shows it, so the readout never gives it away early.
      if (hit && before <= gx + gw && cursor > gx + gw) hits++;
      flash *= 0.92;
      for (const k of sparks) { k.x += k.vx; k.y += k.vy; k.z += k.vz; k.vz -= 0.06; k.life -= 0.025; }
      sparks = sparks.filter((k) => k.life > 0 && k.z > -1);
      if (cursor > X1 + 30) newSweep();
    },
    draw,
    tap() {
      newSweep(true);
      gx = -30 + Math.random() * 20;
    },
    label: () => (hit && cursor > gx + gw ? 'FAULT INJECTION · GLITCH LANDED · TAP TO FIRE' : 'FAULT INJECTION · DRAG TO ROTATE · TAP TO FIRE'),
  });
}
