import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DEFAULT_SOCIAL_IMAGE, socialPreview } from '../src/data/site.ts';
import { DIST, allHtmlFiles, readPage } from './helpers.mjs';

const decode = (html) => html.replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&amp;/g, '&');

// Each project page adds one entry here.
const PAGES = [
  { route: '/research/orbit/', repo: 'https://github.com/seedon198/orbit', file: 'src/pages/research/orbit.astro', section: 'earth-observation', checked: '2026-12-20' },
  { route: '/research/farsight/', repo: 'https://github.com/seedon198/Farsight', file: 'src/pages/research/farsight.astro' },
  { route: '/research/magnetite/', repo: 'https://github.com/seedon198/magnetite', file: 'src/pages/research/magnetite.astro', noImages: true },
  { route: '/research/hardware-hacking-starter-pack/', repo: 'https://github.com/seedon198/Hardware-Hacking-Starter-Pack', file: 'src/pages/research/hardware-hacking-starter-pack.astro', noImages: true },
  { route: '/research/dronesec-resources/', repo: 'https://github.com/seedon198/DroneSec-Resources', file: 'src/pages/research/dronesec-resources.astro', noImages: true },
];

for (const p of PAGES) {
  test(`${p.route} has one h1, its repo, the maintainer and a way back`, () => {
    const html = readPage(p.route);
    assert.equal(html.match(/<h1\b/g)?.length, 1);
    assert.ok(html.includes(`href="${p.repo}"`));
    assert.ok(html.includes('href="/team/adlin-seedon-dsouza/"'));
    assert.ok(html.includes(`href="/research/#${p.section ?? 'open-source'}"`));
  });

  test(`${p.route} is linked from the Research page`, () => {
    assert.ok(readPage('/research/').includes(`href="${p.route}"`));
  });

  test(`${p.route} images are local with alt text and a size`, () => {
    const all = readPage(p.route).match(/<img\b[^>]*>/g) ?? [];
    for (const tag of all) assert.match(tag, /\ssrc="\/(images|_astro)\//, tag);
    const imgs = all.filter((t) => t.includes('src="/images/')); // the layout's own marks are decorative
    if (!p.noImages) assert.ok(imgs.length > 0, 'no content images');
    for (const tag of imgs) {
      const src = tag.match(/\ssrc="([^"]+)"/)[1];
      assert.ok(existsSync(join(DIST, src)), `${src} is missing from dist`);
      assert.match(tag, /\salt="[^"]+"/, tag);
      assert.match(tag, /\swidth="\d+"/, tag);
      assert.match(tag, /\sheight="\d+"/, tag);
    }
  });

  test(`${p.route} source names its repo and when the content was taken`, () => {
    const src = readFileSync(p.file, 'utf8').slice(0, 600);
    assert.ok(src.includes(p.repo) && src.includes(p.checked ?? '2026-12-16'));
  });
}

test('code blocks scroll inside themselves', () => {
  const dir = join(DIST, '_astro');
  const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, f), 'utf8'));
  css.push(readPage('/research/farsight/'));
  assert.ok(css.some((c) => /\.code[^{}]*\spre[^{}]*\{[^}]*overflow-x:\s*auto/.test(c)), 'no overflow-x: auto rule for .code pre');
});

test('farsight page covers talks, install, web UI and responsible use', () => {
  const html = decode(readPage('/research/farsight/'));
  for (const s of ['SecTor 2025', 'DEF CON 34', 'pip install farsight-recon', 'farsight scan', 'v2.0.0', '127.0.0.1',
    'Only scan domains and networks you own or have permission to test.']) assert.ok(html.includes(s), s);
  for (const img of ['farsight-scan-960', 'farsight-graph-960', 'farsight-typosquat-960', 'farsight-report-960']) assert.ok(html.includes(img), img);
  assert.ok(html.includes('href="https://farsight.click/docs/"'));
});

test('magnetite page covers status, diagrams, roadmap and how to try it', () => {
  const html = decode(readPage('/research/magnetite/'));
  for (const s of ['Pre-alpha', 'QEMU', 'v0.5.0', 'cargo xtask run', 'W^X', 'KASLR', 'IOMMU', 'M0', 'M6', 'M7', 'Fe₃O₄']) assert.ok(html.includes(s), s);
  const diagrams = html.match(/<svg[^>]*role="img"[\s\S]*?<\/svg>/g) ?? [];
  for (const d of ['Magnetite architecture', 'Capability model', 'Boot sequence', 'Virtual address space']) {
    assert.equal(diagrams.filter((s) => s.includes(`aria-label="${d}`)).length, 1, d);
  }
  for (const s of diagrams) assert.doesNotMatch(s, /#[0-9a-f]{6}\b|apple-system|ui-monospace/i, 'diagrams use the site tokens');
  assert.ok(!html.includes('boot.gif'));
  assert.ok(html.includes('href="https://github.com/seedon198/magnetite/tree/main/docs/adr"'));
});

test('starter pack page lists all nine sections and 57 chapters', () => {
  const html = decode(readPage('/research/hardware-hacking-starter-pack/'));
  const chapters = html.match(/href="https:\/\/github\.com\/seedon198\/Hardware-Hacking-Starter-Pack\/blob\/main\/sections\/[^"]+\.md"/g) ?? [];
  assert.equal(chapters.length, 57);
  for (const s of ['Foundations', 'Firmware', 'Reverse engineering', 'Embedded security', '220,000', 'Beginner']) assert.ok(html.includes(s), s);
});

test('the starter pack is read on GitHub, with no interactive version offered', () => {
  const html = decode(readPage('/research/hardware-hacking-starter-pack/'));
  const card = decode(readPage('/research/')).match(/<article\b[^>]*>(?:(?!<\/article>)[\s\S])*?Hardware Hacking Starter Pack[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(card, /Free to read/);
  for (const [where, text] of [['page', html], ['card', card]]) {
    assert.doesNotMatch(text, /hw101\.me\/Hardware-Hacking-Starter-Pack/i, where);
    assert.doesNotMatch(text, /interactive|progress tracking|bookmark/i, where);
    // The first button is the guide on GitHub, and no other site is offered beside it.
    const buttons = [...text.matchAll(/<a class="text-link" href="(https:[^"]+)"/g)].map(([, href]) => href);
    assert.deepEqual(buttons, ['https://github.com/seedon198/Hardware-Hacking-Starter-Pack'], where);
  }
  const labels = [...html.matchAll(/<p class="hg-label"[^>]*>(\d{2}) — /g)].map(([, n]) => n);
  assert.deepEqual(labels, ['01', '02', '03', '04', '05']);
});

test('dronesec page covers the learning path, topics and the legal note', () => {
  const html = decode(readPage('/research/dronesec-resources/'));
  for (const s of ['Weeks 1–4', 'Weeks 5–12', 'Weeks 13–24', 'Weeks 25+', 'MAVLink', 'SDR', 'Firmware', 'CTF']) assert.ok(html.includes(s), s);
  assert.match(html, /legal/i);
});

test("Adlin's profile links to the project pages", () => {
  const html = readPage('/team/adlin-seedon-dsouza/');
  for (const p of PAGES) assert.ok(html.includes(`href="${p.route}"`), p.route);
});

test("the Farsight page and Adlin's profile list the same Farsight talks", () => {
  // Title and link of every talk row that names Farsight, in page order.
  const talks = (route) => [...decode(readPage(route)).matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>\s*(Farsight: [^<]+?)\s*</g)].map(([, href, title]) => `${title} | ${href}`);
  const onPage = talks('/research/farsight/');
  assert.ok(onPage.length >= 3, `only ${onPage.length} talks found`);
  assert.deepEqual(talks('/team/adlin-seedon-dsouza/'), onPage);
});

test('home carousel links to Farsight talks listed on the project page', () => {
  const carousel = readPage('/').split('id="talks"')[1].split('</section>')[0];
  const slides = carousel.match(/<article\b[^>]*>[\s\S]*?<\/article>/g) ?? [];
  const farsight = slides.filter(slide => slide.includes('Farsight'));
  assert.equal(farsight.length, 3);
  const page = readPage('/research/farsight/');
  for (const slide of farsight) {
    const link = slide.match(/href="[^"]+"/)?.[0];
    assert.ok(link && page.includes(link), link);
  }
  const sector = farsight.find(slide => slide.includes('SecTor'));
  assert.match(sector, />1–2 Oct 2025<\/p>/);
});

test('Orbit explains overlap, cloud coverage, scene selection and local access', () => {
  const html = readPage('/research/orbit/');
  for (const label of ['full', 'partial', 'none']) {
    assert.ok(html.includes(`value="${label}"`), label);
  }
  for (const text of ['4% cloud', '12% cloud', '250 recent scenes', 'PLANET_API_KEY', '127.0.0.1:5000']) {
    assert.ok(html.includes(text), text);
  }
  for (const image of ['live', 'filters']) {
    assert.ok(html.includes(`href="/images/research/orbit-${image}.webp"`));
  }
  assert.ok(html.includes('https://hexguard.net/images/research/orbit-social.png'));
  assert.ok(existsSync(join(DIST, 'images/research/orbit-social.png')));
  assert.doesNotMatch(html, /seedon198\.github\.io|Aral Sea/i);
});

test('Research and project pages have their own social previews and other pages keep the default', () => {
  const meta = (route, name) => readPage(route).match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
  const previews = {
    '/research/': '/images/research/research-social.png',
    '/research/farsight/': '/images/research/farsight-social.png',
    '/research/exoseeker/': '/images/research/exoseeker-social.png',
    '/research/magnetite/': '/images/research/magnetite-social.png',
    '/research/orbit/': '/images/research/orbit-social.png',
    '/': '/og.png',
    '/research/dronesec-resources/': '/og.png',
    '/research/hardware-hacking-starter-pack/': '/og.png',
  };
  for (const [route, image] of Object.entries(previews)) {
    for (const name of ['og:image', 'twitter:image']) assert.equal(meta(route, name), `https://hexguard.net${image}`, `${route} ${name}`);
  }
  for (const route of ['/research/', '/research/farsight/', '/research/exoseeker/', '/research/magnetite/']) {
    const png = readFileSync(join(DIST, previews[route]));
    assert.equal(png.toString('latin1', 1, 4), 'PNG', route);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 640], route); // width and height in the PNG header
  }
  const descriptions = {
    '/research/': /^SHURIKEN Mk\.I.*3D render.*whole board.*in development and not yet tested on real hardware/,
    '/research/farsight/': /^Farsight: open-source recon and threat-intelligence framework in Python\..*recoloured screenshot.*example\.com/,
    '/research/exoseeker/': /^ExoSeeker.*planet crossing its star/,
    '/research/magnetite/': /^Magnetite.*capability-based x86-64 microkernel in Rust, hardened by construction.*Fe₃O₄/,
    '/research/orbit/': /^Orbit.*satellite.*Earth/,
  };
  for (const [route, pattern] of Object.entries(descriptions)) {
    const alt = meta(route, 'og:image:alt');
    assert.match(alt ?? '', pattern, `${route} og:image:alt`);
    assert.equal(meta(route, 'twitter:image:alt'), alt, `${route} twitter:image:alt`);
  }
});

test('every page using the default social image describes it once in each tag', () => {
  const contents = (html, name) => [...html.matchAll(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`, 'g'))].map((m) => m[1]);
  const text = 'HexGuard Security: Hardware, Firmware, Product Security. An orange hexagonal H mark beside the company name on a dark background.';
  const own = ['/research/', '/research/farsight/', '/research/exoseeker/', '/research/magnetite/', '/research/orbit/'].map((route) => join(DIST, route, 'index.html'));
  for (const file of allHtmlFiles()) {
    const html = readFileSync(file, 'utf8');
    const isDefault = !own.includes(file);
    assert.equal(contents(html, 'og:image')[0] === 'https://hexguard.net/og.png', isDefault, file);
    for (const name of ['og:image:alt', 'twitter:image:alt']) {
      const found = contents(html, name);
      assert.equal(found.length, 1, `${file} ${name}`);
      assert.equal(found[0] === text, isDefault, `${file} ${name}`);
    }
  }
});

test('a page with its own social image never inherits the default description', () => {
  assert.equal(socialPreview().alt, DEFAULT_SOCIAL_IMAGE.alt);
  assert.deepEqual(socialPreview('/images/own.png'), { src: '/images/own.png', alt: undefined });
  assert.deepEqual(socialPreview('/images/own.png', 'Its own text'), { src: '/images/own.png', alt: 'Its own text' });
});
