import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { DIST, allHtmlFiles } from './helpers.mjs';

const pages = allHtmlFiles().map((file) => ({ name: relative(DIST, file), html: readFileSync(file, 'utf8') }));
const textOf = (html) => html.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
// The AI-tool name is decoded at runtime so this file never contains it.
const AI = Buffer.from('Y2xhdWRl', 'base64').toString();
const AI_RE = new RegExp(AI, 'i');
const BANNED = new RegExp(`pentest|penetration test|vapt|consultation|engagement|our services|clients|${AI}`, 'i');

test('every page is built', () => {
  assert.ok(pages.length >= 7, `only ${pages.length} pages`);
});

test('the old CIN appears nowhere', () => {
  for (const { name, html } of pages) assert.ok(!html.includes('U72900KA2024PTC186498'), name);
});

test('no page offers assessment services or mentions AI tooling', () => {
  for (const { name, html } of pages) {
    assert.doesNotMatch(textOf(html), BANNED, name);
    assert.doesNotMatch(html, AI_RE, name);
  }
});

// The home page, the three pages with hero art and the two talk lists with an "Upcoming" tag each load one script, from a local file.
const SCRIPTED = ['index.html', 'research/index.html', 'about/index.html', 'contact/index.html', 'research/farsight/index.html', 'team/adlin-seedon-dsouza/index.html'];

test('only the hero and talk list pages run a script, loaded from hexguard.net, never inline', () => {
  for (const { name, html } of pages) {
    const tags = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
    if (!SCRIPTED.includes(name)) {
      assert.equal(tags.length, 0, `${name} has a script`);
      continue;
    }
    assert.equal(tags.length, 1, `${name} should load exactly one script`);
    const [tag, body] = tags[0];
    assert.match(tag, /\ssrc="\/_astro\/[^"]+\.js"/, `${name}: script must be a local file`);
    assert.equal(body.trim(), '', `${name}: script must not be inline`);
  }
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

test('no tracked file path mentions AI tooling', () => {
  const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' });
  assert.doesNotMatch(files, AI_RE);
});

test('no tracked file content mentions AI tooling', () => {
  let hits = '';
  try {
    hits = execFileSync('git', ['grep', '-I', '-i', '-l', AI], { encoding: 'utf8' });
  } catch (e) {
    if (e.status !== 1) throw e; // git grep exits 1 when nothing matches
  }
  assert.equal(hits.trim(), '', `files mention it:\n${hits}`);
});

test('no commit message carries AI attribution', () => {
  const log = execFileSync('git', ['log', '--format=%B'], { encoding: 'utf8' });
  assert.doesNotMatch(log, AI_RE);
  assert.doesNotMatch(log, /co-authored-by/i);
});

test('no page carries a parseable email address or a mailto link', () => {
  for (const { name, html } of pages) {
    assert.doesNotMatch(html, /mailto:/i, `${name} has a mailto link`);
    assert.doesNotMatch(html, /[\w.+-]+@[\w-]+\.[\w.]+/, `${name} has a raw email address`);
    assert.doesNotMatch(html, /email_off/, `${name} still has Cloudflare email_off markers`);
  }
});

test('addresses are written as name [at] domain', () => {
  const contact = pages.find((p) => p.name === 'contact/index.html').html;
  for (const user of ['marketing', 'security']) assert.match(contact, new RegExp(`${user} \\[at\\] hexguard\\.net`));
  const privacy = pages.find((p) => p.name === 'privacy/index.html').html;
  assert.match(privacy, /privacy \[at\] hexguard\.net/);
});
