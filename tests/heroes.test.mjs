import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DIST, readPage } from './helpers.mjs';

const HEROES = { '/research/': 'glitch', '/about/': 'assemble', '/contact/': 'signal' };

for (const [route, scene] of Object.entries(HEROES)) {
  test(`${route} has the ${scene} hero beside its intro, with the logo for visitors without JavaScript`, () => {
    const html = readPage(route);
    const intro = html.match(/<section class="intro has-art[\s\S]*?<\/section>/)?.[0] ?? '';
    const art = intro.match(/<div class="art"[^>]*>[\s\S]*?<\/div>/)?.[0] ?? '';
    assert.match(art, new RegExp(`data-hero="${scene}"`));
    assert.match(art, /aria-hidden="true"/);
    assert.match(art, /<canvas\b[^>]*class="scene"/);
    assert.match(art, /<img\b[^>]*hexguard-mark-signal/);
    assert.match(intro, /<h1\b/);
  });

  test(`${route} hero script respects reduced motion and pauses when not visible`, () => {
    const src = readPage(route).match(/<script\b[^>]*src="([^"]+)"/)?.[1];
    assert.ok(src, 'no hero script');
    const js = readFileSync(join(DIST, src), 'utf8');
    assert.match(js, /prefers-reduced-motion/);
    assert.match(js, /IntersectionObserver/);
    assert.match(js, /visibilitychange/);
  });
}
