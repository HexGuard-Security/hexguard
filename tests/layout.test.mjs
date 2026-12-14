import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readPage } from './helpers.mjs';

const SOCIALS = [
  'https://x.com/hexguardsec',
  'https://www.linkedin.com/company/hexguardsec',
  'https://github.com/HexGuard-Security',
  'https://www.facebook.com/hexguardsec',
  'https://www.instagram.com/hexguardsec',
  'https://www.youtube.com/@hexguardsec',
];

const home = () => readPage('/');

test('home title is the bare company name', () => {
  assert.match(home(), /<title>HexGuard Security<\/title>/);
});

test('home has a non-empty meta description', () => {
  assert.match(home(), /<meta name="description" content="[^"]+"/);
});

test('home canonical URL is https://hexguard.net/', () => {
  assert.match(home(), /<link rel="canonical" href="https:\/\/hexguard\.net\/"/);
});

test('og:image is an absolute same-site URL', () => {
  assert.match(home(), /<meta property="og:image" content="https:\/\/hexguard\.net\/[^"]+"/);
});

test('footer shows the legal name and the correct CIN', () => {
  const html = home();
  assert.ok(html.includes('U62011KA2025OPC196911'));
  assert.ok(html.includes('HexGuard Security (OPC) Private Limited'));
});

test('favicon and manifest are linked', () => {
  const html = home();
  assert.ok(html.includes('href="/favicon.ico"'));
  assert.ok(html.includes('href="/site.webmanifest"'));
});

test('all six social accounts are linked', () => {
  const html = home();
  for (const href of SOCIALS) assert.ok(html.includes(`href="${href}"`), href);
});

test('header links to Research, About, Contact and HWDOJO', () => {
  const html = home();
  for (const href of ['/research/', '/about/', '/contact/']) assert.ok(html.includes(`href="${href}"`), href);
  assert.match(html, /href="https:\/\/hwdojo\.com\/?"/);
});
