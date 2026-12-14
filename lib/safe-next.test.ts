import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safeNext } from './safe-next.ts';

test('обычные внутренние пути пропускает', () => {
  assert.equal(safeNext('/nomination/truby-king'), '/nomination/truby-king');
  assert.equal(safeNext('/results'), '/results');
  assert.equal(safeNext('/'), '/');
});

test('чужие и кривые адреса режет на корень', () => {
  assert.equal(safeNext('//evil.example'), '/');
  assert.equal(safeNext('/\\evil.example'), '/');
  assert.equal(safeNext('https://evil.example'), '/');
  assert.equal(safeNext('evil.example'), '/');
  assert.equal(safeNext(undefined), '/');
  assert.equal(safeNext(''), '/');
});

test('на /auth не пускает — иначе цикл редиректов', () => {
  assert.equal(safeNext('/auth'), '/');
  assert.equal(safeNext('/auth/callback?code=x'), '/');
});
