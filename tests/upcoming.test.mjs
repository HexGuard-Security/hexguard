import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { BLACK_HAT_ASIA_2027_START as START } from '../src/data/events.ts';
import { showUpcoming } from '../src/scripts/upcoming.ts';
import { DIST, readPage } from './helpers.mjs';

const PAGES = ['/contact/', '/research/farsight/', '/team/adlin-seedon-dsouza/'];

test('the shared start time matches the home page', () => {
  const starts = [...readPage('/').matchAll(/data-start="([^"]*)"/g)].map(([, start]) => start);
  assert.deepEqual(starts, [START]);
});

for (const route of PAGES) {
  test(`${route} has one Upcoming tag, on Black Hat Asia, hidden until the script runs`, () => {
    const html = readPage(route);
    assert.equal(html.match(/Upcoming/g)?.length, 1);
    const item = html.match(/<li\b(?:(?!<\/li>)[\s\S])*Upcoming[\s\S]*?<\/li>/)?.[0] ?? '';
    assert.match(item, /Black Hat Asia/);
    const tag = item.match(/<span\b[^>]*>Upcoming<\/span>/)?.[0] ?? '';
    assert.match(tag, /class="tag"/);
    assert.match(tag, /\shidden[\s>]/);
    assert.equal(tag.match(/data-start="([^"]*)"/)?.[1], START);
  });

  test(`${route} styles do not show a hidden tag`, () => {
    const sheets = [...readPage(route).matchAll(/<link\b[^>]*href="([^"]+\.css)"/g)];
    const css = sheets.map(([, href]) => readFileSync(join(DIST, href), 'utf8')).join('\n');
    const selectors = [...css.matchAll(/([^{}]+)\{[^{}]*\bdisplay:[^{}]*\}/g)]
      .map(([, selector]) => selector.trim()).filter((selector) => /\.tag(?![\w-])/.test(selector));
    assert.ok(selectors.length, 'no tag style');
    for (const selector of selectors) assert.match(selector, /:not\(\[hidden\]\)/);
  });

  test(`${route} loads the script that shows the tag`, () => {
    const src = readPage(route).match(/<script\b[^>]*src="([^"]+)"/)?.[1];
    assert.ok(src, 'no script');
    const file = join(DIST, src);
    const js = readFileSync(file, 'utf8');
    // The build may put the shared code in a file that the page's script imports.
    const imports = [...js.matchAll(/(?:from|import)\s*["'`](\.[^"'`]+)["'`]/g)]
      .map(([, path]) => readFileSync(join(file, '..', path), 'utf8'));
    assert.match([js, ...imports].join('\n'), /\.tag\[data-start\]/);
  });
}

test('the tag shows just before the start and hides at the start', (t) => {
  const tag = { hidden: true, dataset: { start: START } };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const document = { querySelectorAll: (selector) => (selector === '.tag[data-start]' ? [tag] : []) };
  Object.defineProperty(globalThis, 'document', { value: document, configurable: true });
  t.after(() => (original ? Object.defineProperty(globalThis, 'document', original) : delete globalThis.document));

  // Midnight in Singapore is 16:00 the day before in UTC.
  const start = Date.UTC(2027, 1, 27, 16);
  t.mock.timers.enable({ apis: ['Date'], now: start - 1 });
  showUpcoming();
  assert.equal(tag.hidden, false);

  t.mock.timers.setTime(start);
  showUpcoming();
  assert.equal(tag.hidden, true);

  t.mock.timers.setTime(start + 1);
  showUpcoming();
  assert.equal(tag.hidden, true);
});
