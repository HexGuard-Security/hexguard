import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DIST, readPage } from './helpers.mjs';

test('CNAME is hexguard.net', () => {
  assert.equal(readFileSync(join(DIST, 'CNAME'), 'utf8').trim(), 'hexguard.net');
});

test('home page is built', () => {
  assert.match(readPage('/'), /<html lang="en"/);
});
