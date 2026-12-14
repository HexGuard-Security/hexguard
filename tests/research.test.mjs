import assert from 'node:assert/strict';
import { test } from 'node:test';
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
  for (const status of ['In development', 'On the drawing board', 'Coming soon']) assert.ok(html.includes(status), status);
});

test('research links SHURIKEN to its hwdojo page and points to the full arsenal', () => {
  const html = page();
  assert.ok(html.includes('href="https://hwdojo.com/arsenal/shuriken-mk1"'));
  assert.ok(html.includes('hwdojo.com/arsenal'));
});

test('research has exactly one h1', () => {
  assert.equal(page().match(/<h1[\s>]/g)?.length, 1);
});

test('research title', () => {
  assert.match(page(), /<title>Research \| HexGuard Security<\/title>/);
});
