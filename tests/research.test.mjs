import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOOLS } from '../src/data/arsenal.ts';
import { readPage } from './helpers.mjs';

const page = () => readPage('/research/');

test('research lists all four tools', () => {
  const html = page();
  for (const name of ['SHURIKEN Mk.I', 'Fault-injection glitcher', 'Dojo Probe', 'Practice targets']) {
    assert.ok(html.includes(name), name);
  }
});

test('research shows every status', () => {
  const html = page();
  for (const status of ['In development', 'On the drawing board', 'In planning']) assert.ok(html.includes(status), status);
});

test('research links SHURIKEN to its hwdojo page and points to the full arsenal', () => {
  const html = page();
  assert.ok(html.includes('href="https://hwdojo.com/arsenal/shuriken-mk1"'));
  assert.ok(html.includes('hwdojo.com/arsenal'));
});

test('each drawing-board card links to the tools section on hwdojo', () => {
  const cards = [...page().matchAll(/<article class="tool"[\s\S]*?<\/article>/g)].map((m) => m[0]);
  for (const name of ['Fault-injection glitcher', 'Dojo Probe']) {
    const card = cards.find((c) => c.match(/<h3[^>]*>([^<]*)</)?.[1] === name) ?? '';
    const links = [...card.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(links, ['https://hwdojo.com/arsenal#tools'], name);
  }
});

test('the drawing-board tools are described as proposals, without unsupported details', () => {
  const section = page().match(/<section[^>]*\sid="drawing-board"[\s\S]*?<\/section>/)?.[0] ?? '';
  const cards = [...section.matchAll(/<article class="tool"[\s\S]*?<\/article>/g)].map((m) => m[0]);
  for (const name of ['Fault-injection glitcher', 'Dojo Probe']) {
    const card = cards.find((c) => c.match(/<h3[^>]*>([^<]*)</)?.[1] === name) ?? '';
    assert.match(card, /<p class="tagline"[^>]*>[^<]*\b(proposed|concept)\b/i, name);
    assert.match(card, /data-status="On the drawing board"/, name);
    assert.doesNotMatch(card, /\d\s*V\b|Wi-?Fi|no screen/i, name);
  }
  assert.equal(section.match(/The designs and specifications may change\./g)?.length, 1);
});

test('the research introduction and description call the probe and glitcher concepts', () => {
  assert.match(page(), /<p class="lede"[^>]*>[^<]*a probe and a glitcher are early concepts\./);
  assert.match(page(), /<meta name="description" content="[^"]*concepts for a fault-injection glitcher and the Dojo Probe/);
});

// The page does not show this link today, so check the data.
test('the practice targets entry points to the targets section on hwdojo', () => {
  assert.equal(TOOLS.find((t) => t.name === 'Practice targets')?.href, 'https://hwdojo.com/arsenal#targets');
});

test('the SHURIKEN and general arsenal links have no section address', () => {
  assert.equal(TOOLS.find((t) => t.name === 'SHURIKEN Mk.I')?.href, 'https://hwdojo.com/arsenal/shuriken-mk1');
  const hrefOf = (text) => [...page().matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>([^<]*)</g)].find((m) => m[2].startsWith(text))?.[1];
  assert.equal(hrefOf('Full build log on hwdojo.com'), 'https://hwdojo.com/arsenal/shuriken-mk1');
  assert.equal(hrefOf('All tools on hwdojo.com/arsenal'), 'https://hwdojo.com/arsenal');
});

test('research has exactly one h1', () => {
  assert.equal(page().match(/<h1[\s>]/g)?.length, 1);
});

test('research title', () => {
  assert.match(page(), /<title>Research \| HexGuard Security<\/title>/);
});

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './helpers.mjs';

const main = () => page().match(/<main[\s\S]*<\/main>/)?.[0] ?? '';
// Images in the content; the hero art's fallback logo is decorative (aria-hidden), so it is left out.
const imgs = () => [...main().replace(/<div class="art"[^>]*aria-hidden="true"[\s\S]*?<\/div>/, '').matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);

test('research shows SHURIKEN renders, the board table and the firmware screens', () => {
  const html = page();
  for (const s of ['shuriken-mk1-960.webp', 'shuriken-mk1-front-960.webp', 'shuriken-mk1-back-960.webp', 'shuriken-mk1-layout-960.webp']) assert.ok(html.includes(s), s);
  for (const chip of ['CC1101', 'SX1262', 'ST25R3916', 'nRF24L01+', 'TSOP75438', 'ST7789V', 'MAX17048']) assert.ok(html.includes(chip), chip);
  for (const ui of ['home', 'subghz', 'gpio', 'files', 'settings', 'about']) assert.ok(html.includes(`shuriken-ui-${ui}.png`), ui);
  assert.ok(html.includes('href="https://github.com/seedon198/Shuriken-MKI"'));
});

test('SHURIKEN pictures are visibly labelled as renders, and the layout as a layout', () => {
  const figures = [...main().matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map((m) => m[0]);
  const captionOf = (file) => figures.find((f) => f.includes(`src="/images/research/${file}"`))?.match(/<figcaption[^>]*>([^<]*)</)?.[1].trim();
  assert.equal(captionOf('shuriken-mk1-960.webp'), '3D render');
  assert.equal(captionOf('shuriken-mk1-front-960.webp'), 'Front · 3D render');
  assert.equal(captionOf('shuriken-mk1-back-960.webp'), 'Back · 3D render');
  assert.equal(captionOf('shuriken-mk1-layout-960.webp'), 'PCB layout');
  assert.match(main(), /<span class="render-note"[^>]*>A render is made from the design file and is not a photograph of a working board\.<\/span>/);
});

test('the SHURIKEN gallery shows each picture in full, at its natural proportions', () => {
  const gallery = main().match(/<ul class="gallery"[\s\S]*?<\/ul>/)?.[0] ?? '';
  const sizes = [...gallery.matchAll(/<img\b[^>]*\swidth="(\d+)" height="(\d+)"/g)].map((m) => `${m[1]}x${m[2]}`);
  assert.deepEqual(sizes, ['960x1703', '960x1693', '960x1666']);
  const source = readFileSync(new URL('../src/pages/research.astro', import.meta.url), 'utf8');
  const rules = [...source.matchAll(/\.gallery img \{([^}]*)\}/g)].map((m) => m[1]);
  assert.equal(rules.length, 1);
  assert.match(rules[0], /(^|\s)height: auto;/);
  assert.doesNotMatch(rules[0], /aspect-ratio|object-fit|max-height|overflow/);
});

test('the Sub-GHz screen is a preview with sample data in its caption and alt text', () => {
  const figure = main().match(/<figure\b[^>]*>\s*<img[^>]*shuriken-ui-subghz\.png[\s\S]*?<\/figure>/)?.[0] ?? '';
  assert.match(figure, /<figcaption[^>]*>Sub-GHz: a preview with sample data<\/figcaption>/);
  assert.match(figure, /\salt="A preview of the Sub-GHz app with sample data:/);
  assert.doesNotMatch(page(), /live spectrum/i);
});

test('research shows the SHURIKEN build, 3 of 11 steps done', () => {
  const html = page();
  assert.equal(html.match(/data-step=/g)?.length, 11);
  assert.equal(html.match(/data-step="done"/g)?.length, 3);
  assert.ok(html.includes('Hand-solder the LoRa module, display and battery'));
});

test('research lists all eleven practice targets', () => {
  const html = page();
  assert.match(html, /Physical versions of all eleven boards are still in planning/);
  assert.doesNotMatch(html, /built for real/i);
  assert.equal(html.match(/No Labs yet/g)?.length, 2);
  assert.equal(html.match(/Runs [0-9]+ Labs?/g)?.length, 9);
  for (const t of ['hwdojo-doorlock', 'hwdojo-router', 'hwdojo-keypad', 'hwdojo-securegate', 'hwdojo-cam', 'hwdojo-door', 'hwdojo-node', 'hwdojo-plug', 'hwdojo-thermostat', 'Glitch target', 'PCB reverse-engineering board']) {
    assert.ok(html.includes(t), t);
  }
});

test('research lists the open-source projects with their repositories', () => {
  const html = page();
  for (const r of ['Farsight', 'magnetite', 'Hardware-Hacking-Starter-Pack', 'DroneSec-Resources']) {
    assert.ok(html.includes(`href="https://github.com/seedon198/${r}"`), r);
  }
  assert.ok(html.includes('farsight-graph-960.webp') && html.includes('magnetite.webp'));
});

test('every research image is local, exists, has alt text and a size', () => {
  const list = imgs();
  assert.ok(list.length >= 12, `only ${list.length} images`);
  for (const tag of list) {
    const src = tag.match(/\ssrc="([^"]+)"/)?.[1] ?? '';
    assert.match(src, /^\/(images|_astro)\//, tag);
    assert.ok(existsSync(join(DIST, src)), `missing ${src}`);
    assert.match(tag, /\salt="[^"]+"/, `no alt: ${src}`);
    assert.match(tag, /\swidth="\d+"/, `no width: ${src}`);
    assert.match(tag, /\sheight="\d+"/, `no height: ${src}`);
  }
});

test('research headline is the approved wording', () => {
  assert.match(page(), /<h1[^>]*>Open tools for hardware security research<\/h1>/);
});

test('ExoSeeker is reachable from Astronomy and explains its validation scope', () => {
  const html = readPage('/research/exoseeker/');
  assert.ok(page().includes('href="/research/exoseeker/"'));
  assert.ok(html.includes('href="/research/#astronomy"'));
  assert.match(html, /<h1[^>]*>ExoSeeker Observatory<\/h1>/);
  assert.ok(html.includes('href="https://github.com/seedon198/exoseeker"'));
  assert.match(html, /No new planet is claimed/);
});

test('the Astronomy summary describes the recovery test, not a planet-versus-binary test', () => {
  const section = page().match(/<section[^>]*\sid="astronomy"[\s\S]*?<\/section>/)?.[0] ?? '';
  const summary = section.match(/<p class="tagline"[^>]*>([^<]*)</)?.[1] ?? '';
  assert.match(summary, /added 640 simulated planet signals to real observations of two stars/);
  assert.match(summary, /how many the search recovered after masking .* and after subtracting/);
  assert.doesNotMatch(section, /tell them apart|distinguish|classif|discover|confirm/i);
  // The summary's number and stars come from the project page.
  assert.match(readPage('/research/exoseeker/'), /<strong[^>]*>640 simulated transits<\/strong> to real observations of WASP-18 and WASP-4\./);
});

test('ExoSeeker includes the transit controls, full-size observations and trial denominators', () => {
  const html = readPage('/research/exoseeker/');
  assert.equal(html.match(/type="radio"/g)?.length, 3);
  const images = [...html.matchAll(/src="(\/images\/research\/exoseeker[^"]*\.webp)"/g)];
  assert.equal(new Set(images.map(m => m[1])).size, 9);
  for (const [, src] of images) assert.ok(html.includes(`href="${src}"`));
  for (const max of [640, 542, 1000]) assert.ok(html.includes(`max="${max}"`));
});
