import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { readPage, DIST } from './helpers.mjs';

const home = () => readPage('/');

test('hero carries the brand tagline label', () => {
  assert.ok(home().includes('HARDWARE · FIRMWARE · PRODUCT SECURITY'));
});

test('home has exactly one visible h1 with the headline', () => {
  const h1s = home().match(/<h1[^>]*>[\s\S]*?<\/h1>/g) ?? [];
  assert.equal(h1s.length, 1);
  assert.doesNotMatch(h1s[0], /visually-hidden/);
  assert.match(h1s[0], /Hardware security, taught and researched in the open/);
});

test('home shows the HWDOJO endorsed lockup', () => {
  assert.match(home(), /hwdojo-lockup-horizontal-endorsed/);
});

test('HWDOJO block shows the stats and CHH', () => {
  const html = home();
  for (const s of ['20', '107', 'Paths', 'Lessons', 'Labs', 'Certified Hardware Hacker']) assert.ok(html.includes(s), s);
});

test('HWDOJO block says the CHH exam is separate from the Paths', () => {
  const point = home().match(/<h3[^>]*>Certified Hardware Hacker<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
  assert.match(point, /certification exam is separate/);
  assert.doesNotMatch(home(), /counts towards CHH/);
});

test('HWDOJO block says how Paths, Lessons, Labs and Checkpoints fit together', () => {
  const html = home();
  const point = html.match(/<h3[^>]*>Paths<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
  const sentence = 'Paths combine Lessons with hands-on Labs, and many Lessons include a Checkpoint to test what you learned.';
  assert.ok(point.endsWith(sentence));
  assert.equal(html.split(sentence).length - 1, 1);
  assert.doesNotMatch(html, /Each Path ends in checkpoints/i);
});

test('home features SHURIKEN with its progress', () => {
  const html = home();
  assert.ok(html.includes('SHURIKEN Mk.I'));
  assert.ok(html.includes('3 of 11'));
});

test('HWDOJO block says the Lab boards are simulated', () => {
  const pitch = home().match(/<p class="pitch"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
  assert.match(pitch, /boards in our Labs are simulated/);
  assert.match(pitch, /learn by taking it apart/);
  assert.doesNotMatch(home(), /Open a real board/);
});

test('SHURIKEN card says it is untested on real hardware, as the Research page does', () => {
  const card = home().match(/<article class="featured"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(card, /SHURIKEN Mk\.I/);
  assert.match(card, /It has not been tested on real hardware yet\./);
  assert.match(readPage('/research/'), /Nothing has been tested on real hardware yet/);
});

test('home links to research, about and hwdojo.com', () => {
  const html = home();
  assert.ok(html.includes('href="/research/"'));
  assert.ok(html.includes('href="/about/"'));
  assert.match(html, /href="https:\/\/hwdojo\.com\/?"/);
});

test('home describes the past only in the approved wording', () => {
  const html = home();
  assert.doesNotMatch(html, /testing hardware and software/i);
  assert.ok(html.includes('doing hardware and software security work for companies'));
});

test('focus outline on the light about strip is ink, not signal (contrast on bone)', () => {
  const dir = join(DIST, '_astro');
  const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  assert.match(css, /\.about-strip[^{}]*:focus-visible[^{}]*\{[^}]*outline-color:\s*(var\(--hg-ink\)|#121212)/i);
});

test('hero has the teardown canvas and keeps the logo for visitors without JavaScript', () => {
  const art = home().match(/<div class="art"[\s\S]*?<\/div>/)?.[0] ?? '';
  assert.match(art, /<canvas\b[^>]*class="teardown"/);
  assert.doesNotMatch(home(), /class="glitch"/);
  assert.match(art, /<img\b[^>]*hexguard-mark-signal/);
});

test('the hero script respects reduced motion and pauses when not visible', () => {
  const src = home().match(/<script\b[^>]*src="([^"]+)"/)?.[1];
  assert.ok(src, 'no hero script');
  const js = readFileSync(join(DIST, src), 'utf8');
  assert.match(js, /prefers-reduced-motion/);
  assert.match(js, /IntersectionObserver/);
  assert.match(js, /visibilitychange/);
});

test('conference carousel links each session and credits Cloudrift on both slides', () => {
  const talks = home().split('id="talks"')[1].split('</section>')[0];
  const slides = talks.match(/<article\b[^>]*>[\s\S]*?<\/article>/g) ?? [];
  assert.doesNotMatch(talks, /Presented by HexGuard/);
  assert.match(talks, /aria-label="Pause slideshow"/);
  assert.equal(slides.length, 5);
  assert.equal(slides.filter(s => s.includes('Cloudrift')).length, 2);
  for (const slide of slides) {
    assert.match(slide, /href="https:\/\/((?:www\.)?blackhat\.com|www\.appsecvillage\.com)\//);
    if (slide.includes('Cloudrift')) assert.match(slide, /Developed by Hare Krishan\./);
  }
});

test('View session links have distinct accessible names', () => {
  const links = [...home().matchAll(/<a\b([^>]*)>View session ↗<\/a>/g)];
  assert.ok(links.length > 1);
  const names = links.map(([, attrs]) => attrs.match(/aria-label="([^"]+)"/)?.[1] ?? 'View session ↗');
  assert.equal(new Set(names).size, links.length);
});

test('January magazine promotion directs readers to HW101 and serves only the cover here', () => {
  const html = home();
  const promo = html.match(/<aside\b[^>]*aria-label="HexGuard magazine"[\s\S]*?<\/aside>/)?.[0];
  assert.ok(promo);
  assert.ok(html.indexOf(promo) < html.indexOf('<h1'));
  assert.match(promo, /href="https:\/\/hw101\.me\/magazine\/2027-01"/);
  assert.match(promo, /January 2027 · 96 pages/);
  assert.match(promo, /Can your webcam lie to you\?/);
  assert.match(promo, /Read free on HW101/);
  assert.match(promo, /Register or sign in/);
  const cover = promo.match(/<img\b[^>]*src="(\/_astro\/silicon-breach-2027-01\.[^"]+\.webp)"/)?.[1];
  assert.ok(cover);
  assert.deepEqual(readFileSync(join(DIST, cover)), readFileSync('src/assets/silicon-breach-2027-01.webp'));
  assert.doesNotMatch(html, /\/api\/community\/magazine\//);
  assert.ok(!readdirSync(DIST, { recursive: true }).some((path) => /silicon-breach.*\.(pdf|zip)$/i.test(path)));
});
