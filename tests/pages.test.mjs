import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROUTES, readPage } from './helpers.mjs';

const TEAM = ["Adlin Seedon D'Souza", "Franveen Deepak D'Souza", 'Madhu M Jadhav', 'Minhaj', 'Mohd. Arif', 'Prashant KV', 'Sanju Patil'];
const CIN = 'U62011KA2025OPC196911';
const decode = (html) => html.replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&amp;/g, '&');

test('about lists all seven team members, in order, each as Team member', () => {
  const html = decode(readPage('/about/'));
  let last = -1;
  for (const name of TEAM) {
    const at = html.indexOf(`>${name}<`);
    assert.ok(at > last, `${name} missing or out of order`);
    last = at;
  }
  assert.equal(html.match(/>Team member</g)?.length, TEAM.length);
});

test('about shows no individual roles', () => {
  assert.doesNotMatch(readPage('/about/'), /Founder|Advisor|Consultant/);
});

test('about has the approved history line and the CIN', () => {
  const html = readPage('/about/');
  assert.ok(html.includes('began in 2020'));
  assert.ok(html.includes(CIN));
});

test('contact has mailto links, learner support link, CIN and no form', () => {
  const html = readPage('/contact/');
  assert.ok(html.includes('href="mailto:marketing@hwdojo.com"'));
  assert.ok(html.includes('href="mailto:security@hwdojo.com"'));
  assert.ok(html.includes('https://hwdojo.com/contact'));
  assert.ok(html.includes(CIN));
  assert.doesNotMatch(html, /<form/);
});

test('privacy names the privacy address and HWDOJO policy', () => {
  const html = readPage('/privacy/');
  assert.ok(html.includes('privacy@hwdojo.com'));
  assert.ok(html.includes('https://hwdojo.com/legal/privacy'));
});

test('terms link the brand licence and name India', () => {
  const html = readPage('/terms/');
  assert.ok(html.includes('https://github.com/HexGuard-Security/hexguard-brand/blob/main/LICENSE'));
  assert.ok(html.includes('India'));
});

test('404 page exists and links home', () => {
  const html = readPage('/404');
  assert.ok(html.includes('NOTHING AT THIS ADDRESS'));
  assert.ok(html.includes('href="/"'));
});

test('every page has a unique title, one h1 and its own canonical URL', () => {
  const titles = new Set();
  for (const route of ROUTES) {
    const html = readPage(route);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1];
    assert.match(title ?? '', /^(.+ \| )?HexGuard Security$/, route);
    assert.ok(!titles.has(title), `duplicate title ${title}`);
    titles.add(title);
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `${route} h1 count`);
    assert.ok(html.includes(`<link rel="canonical" href="https://hexguard.net${route}"`), `${route} canonical`);
  }
});
