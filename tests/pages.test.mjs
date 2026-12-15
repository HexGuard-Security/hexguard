import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROUTES, readPage } from './helpers.mjs';

const TEAM = ["Adlin Seedon D'Souza", "Franveen Deepak D'Souza", 'Madhu M Jadhav', 'Minhaj', 'Mohd. Arif', 'Prashant KV', 'Sanju Patil'];
const CIN = 'U62011KA2025OPC196911';
const decode = (html) => html.replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&amp;/g, '&');

test('about lists all seven team members, in order, with no Team member label', () => {
  const html = decode(readPage('/about/'));
  let last = -1;
  for (const name of TEAM) {
    const at = html.indexOf(`>${name}<`);
    assert.ok(at > last, `${name} missing or out of order`);
    last = at;
  }
  assert.doesNotMatch(html, /Team member/);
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
  assert.ok(html.includes('href="mailto:marketing@hexguard.net"'));
  assert.ok(html.includes('href="mailto:security@hexguard.net"'));
  assert.ok(html.includes('https://hwdojo.com/contact'));
  assert.ok(html.includes(CIN));
  assert.doesNotMatch(html, /<form/);
});

test('privacy names the privacy address and HWDOJO policy', () => {
  const html = readPage('/privacy/');
  assert.ok(html.includes('privacy@hexguard.net'));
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

const ADLIN = '/team/adlin-seedon-dsouza/';

test("about links Adlin's card to their profile page", () => {
  const html = decode(readPage('/about/'));
  assert.match(html, new RegExp(`<a[^>]*href="${ADLIN}"[^>]*>[\\s\\S]*?Adlin Seedon D'Souza`));
});

test('Adlin profile page has the name, talks, projects and public profiles', () => {
  const html = decode(readPage(ADLIN));
  assert.match(html, /<h1[^>]*>[^<]*Adlin Seedon D'Souza/i);
  for (const s of ['DEF CON', 'Black Hat', 'SecTor', 'Farsight', 'SHURIKEN', 'Hardware Hacking Starter Pack', 'HW101']) {
    assert.ok(html.includes(s), `missing ${s}`);
  }
  for (const href of ['https://github.com/seedon198', 'https://www.linkedin.com/in/seedon/', 'https://x.com/SeedonD']) {
    assert.ok(html.includes(`href="${href}"`), `missing link ${href}`);
  }
  assert.ok(html.includes('href="/about/"'), 'links back to About');
});

test('contact makes no reply-time promise', () => {
  assert.doesNotMatch(readPage('/contact/'), /working days/);
});

test('404 is not indexed and claims no canonical address', () => {
  const html = readPage('/404');
  assert.doesNotMatch(html, /rel="canonical"/);
  assert.doesNotMatch(html, /og:url/);
  assert.match(html, /<meta name="robots" content="noindex"/);
});

test('about no longer heads the registered details "Company"', () => {
  assert.doesNotMatch(readPage('/about/'), /<h2[^>]*>Company<\/h2>/);
});

test('Adlin profile stays humble and has a full About section', () => {
  const html = decode(readPage(ADLIN));
  assert.doesNotMatch(html, /tool builder and teacher|More than ten years|started HexGuard/);
  for (const h of ['Finding weaknesses', 'Building tools', 'Teaching']) {
    assert.match(html, new RegExp(`<h3[^>]*>${h}</h3>`), h);
  }
});

test('Adlin profile shows the portrait, served locally, with alt text', () => {
  const html = decode(readPage(ADLIN));
  const img = html.match(/<img\b[^>]*adlin-seedon-dsouza-960\.webp[^>]*>/)?.[0];
  assert.ok(img, 'no portrait');
  assert.match(img, /alt="Portrait of Adlin Seedon D'Souza[^"]*"/);
  assert.match(img, /\swidth="\d+"/);
});

test('about shows the team as a numbered roster, not tiles', () => {
  const html = decode(readPage('/about/'));
  const roster = html.match(/<ol class="roster"[\s\S]*?<\/ol>/)?.[0] ?? '';
  assert.equal(roster.match(/<li\b/g)?.length, TEAM.length);
  assert.doesNotMatch(html, /class="mono/);
});

test('contact is a full page: routing, disclosure steps, FAQ, events, press kit and office', () => {
  const html = decode(readPage('/contact/'));
  for (const id of ['routes', 'security', 'faq', 'events', 'press', 'office']) {
    assert.match(html, new RegExp(`<section[^>]*id="${id}"`), `missing section ${id}`);
  }
  const disclosure = html.match(/<ol class="steps"[\s\S]*?<\/ol>/)?.[0] ?? '';
  assert.ok((disclosure.match(/<li\b/g)?.length ?? 0) >= 4, 'disclosure needs at least 4 steps');
  assert.ok((html.match(/<details\b/g)?.length ?? 0) >= 5, 'FAQ needs at least 5 questions');
  for (const kit of ['hexguard-brand', 'hwdojo-brand', 'hw101-brand']) {
    assert.ok(html.includes(`href="https://github.com/HexGuard-Security/${kit}"`), `press kit link ${kit}`);
  }
  assert.ok(html.includes('href="mailto:privacy@hexguard.net"'), 'privacy address');
  assert.match(html, /IST|UTC\+5:30/);
  assert.doesNotMatch(html, /<form\b/);
});
