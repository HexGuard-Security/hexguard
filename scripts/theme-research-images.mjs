// Recolours the Farsight and Magnetite images from their repos into the site palette.
// Usage: node scripts/theme-research-images.mjs <farsight repo> <magnetite repo>
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(createRequire(import.meta.url).resolve('astro'));
const sharp = require('sharp');
const [farsight, magnetite] = process.argv.slice(2);
if (!farsight || !magnetite) throw new Error('usage: theme-research-images.mjs <farsight repo> <magnetite repo>');

const root = join(import.meta.dirname, '..');
const IMG = join(root, 'public/images/research');

const INK = [0x12, 0x12, 0x12];
const BONE = [0xed, 0xe9, 0xe1];
const SIGNAL = [0xff, 0x5a, 0x1f];
const STONE_DARK = [0x4d, 0x48, 0x40];
const STONE_LIGHT = [0xa3, 0x9c, 0x90];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Each hue gets its own tone, so colours that tell things apart in the UI still do.
const accent = (h) => (h < 30 || h >= 330 ? SIGNAL : h < 80 ? STONE_DARK : h < 180 ? BONE : STONE_LIGHT);

function hue(r, g, b, max, d) {
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

// Greys run along ink-to-bone (reversed for a light UI); saturated pixels take the accent.
async function recolour(src, out, width, { light, toAccent, full }) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const base = light ? mix(BONE, INK, lum) : mix(INK, BONE, Math.max(0, (lum - 0.065) / 0.9));
    const t = Math.min(1, Math.max(0, (d - 20) / (full - 20)));
    const c = t ? mix(base, toAccent(hue(r, g, b, max, d)), t) : base;
    for (let k = 0; k < 3; k++) data[i + k] = Math.round(c[k]);
  }
  const { width: w, height: h } = await sharp(data, { raw: info }).resize({ width }).webp({ quality: 88 }).toFile(out);
  console.log(out, w, h);
}

for (const id of ['scan', 'graph', 'typosquat', 'report']) {
  await recolour(join(farsight, `docs/assets/web-ui-${id}.png`), join(IMG, `farsight-${id}-960.webp`), 960, { light: true, toAccent: accent, full: 130 });
}
await recolour(join(magnetite, 'docs/assets/brand/social-preview.png'), join(IMG, 'magnetite.webp'), 1280, { light: false, toAccent: () => SIGNAL, full: 90 });

// The diagrams are inlined in the page, so they can use its colour tokens and fonts.
const COLOURS = {
  '#0f1218': 'ink', '#161b23': 'ink', '#1d2330': 'void', '#18213a': 'void',
  '#3a4250': 'stone-dark', '#4a5568': 'stone-dark', '#5c6b85': 'stone-light', '#9198a1': 'stone-light',
  '#e6e9ef': 'bone', '#7fb88a': 'bone', '#e0b062': 'bone', '#7fa6e8': 'signal',
};
for (const id of ['architecture', 'capabilities', 'boot-sequence', 'memory-layout']) {
  const svg = readFileSync(join(magnetite, `docs/assets/${id}.svg`), 'utf8')
    .replace(/#[0-9a-f]{6}\b/gi, (c) => {
      const token = COLOURS[c.toLowerCase()];
      if (!token) throw new Error(`${id}: no site colour for ${c}`);
      return `var(--hg-${token})`;
    })
    .replace(/font-family="-apple-system[^"]*"/g, 'font-family="var(--hg-font-display)"')
    .replace(/font-family="ui-monospace[^"]*"/g, 'font-family="var(--hg-font-mono)"')
    .replace(/ rx="[\d.]+"/g, '');
  writeFileSync(join(root, `src/diagrams/magnetite-${id}.svg`), svg.trim() + '\n');
}
