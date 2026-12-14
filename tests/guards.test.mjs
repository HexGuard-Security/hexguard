import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { DIST, allHtmlFiles } from './helpers.mjs';

const pages = allHtmlFiles().map((file) => ({ name: relative(DIST, file), html: readFileSync(file, 'utf8') }));
const textOf = (html) => html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
const BANNED = /pentest|penetration test|vapt|consultation|engagement|our services/i;

test('every page is built', () => {
  assert.ok(pages.length >= 7, `only ${pages.length} pages`);
});

test('the old CIN appears nowhere', () => {
  for (const { name, html } of pages) assert.ok(!html.includes('U72900KA2024PTC186498'), name);
});

test('no page offers assessment services', () => {
  for (const { name, html } of pages) {
    assert.doesNotMatch(textOf(html), BANNED, name);
  }
});

test('no page contains a script', () => {
  for (const { name, html } of pages) assert.doesNotMatch(html, /<script/i, name);
});

test('every src and link href is same-origin', () => {
  for (const { name, html } of pages) {
    for (const [, url] of html.matchAll(/\ssrc="([^"]*)"/g)) assert.match(url, /^\/(?!\/)/, `${name}: src ${url}`);
    for (const [tag] of html.matchAll(/<link\b[^>]*>/g)) {
      if (/rel="canonical"/.test(tag)) continue; // canonical names our own public URL
      const href = tag.match(/href="([^"]*)"/)?.[1] ?? '';
      assert.match(href, /^\/(?!\/)/, `${name}: link ${href}`);
    }
  }
});

test('every new-tab link has rel noopener', () => {
  for (const { name, html } of pages) {
    for (const [tag] of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) assert.match(tag, /rel="[^"]*noopener/, `${name}: ${tag}`);
  }
});

test('every internal link resolves to a built file without a redirect', () => {
  for (const { name, html } of pages) {
    for (const [, href] of html.matchAll(/<a\b[^>]*href="(\/(?!\/)[^"#?]*)/g)) {
      assert.ok(href.endsWith('/') || /\.[a-z0-9]+$/i.test(href), `${name}: ${href} needs a trailing slash`);
      const target = href.endsWith('/') ? join(DIST, href, 'index.html') : join(DIST, href);
      assert.ok(existsSync(target), `${name}: ${href} is broken`);
    }
  }
});

test('sitemap is built', () => {
  assert.ok(existsSync(join(DIST, 'sitemap-index.xml')));
});

test('no commit message carries AI attribution', () => {
  const log = execFileSync('git', ['log', '--format=%B'], { encoding: 'utf8' });
  assert.doesNotMatch(log, /co-authored-by/i);
});
