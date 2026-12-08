import * as assert from 'assert';
import { clockTime, plural, relativeTime, timeUntil } from './time';

suite('webview time', () => {
  const now = Date.parse('2026-01-01T12:00:00.000Z');

  test('relativeTime uses injectable now', () => {
    assert.strictEqual(relativeTime(now - 20_000, now), 'just now');
    assert.strictEqual(relativeTime(now - 5 * 60_000, now), '5m ago');
    assert.strictEqual(relativeTime(now - 3 * 60 * 60_000, now), '3h ago');
    assert.strictEqual(relativeTime(now - 2 * 24 * 60 * 60_000, now), '2d ago');
  });

  test('relativeTime handles empty and invalid input', () => {
    assert.strictEqual(relativeTime(null, now), '');
    assert.strictEqual(relativeTime('', now), '');
    assert.strictEqual(relativeTime('not-a-date', now), '');
    assert.strictEqual(relativeTime(now, now), 'just now');
    assert.strictEqual(relativeTime(now - 15_000, now), 'just now');
  });

  test('timeUntil uses injectable now', () => {
    assert.strictEqual(timeUntil(now + 30_000, now), 'in a moment');
    assert.strictEqual(timeUntil(now + 30 * 60_000, now), 'in 30m');
    assert.strictEqual(timeUntil(now + 3 * 60 * 60_000, now), 'in 3h');
  });

  test('plural formats counts', () => {
    assert.strictEqual(plural(1, 'item'), '1 item');
    assert.strictEqual(plural(2, 'item'), '2 items');
    assert.strictEqual(plural(2, 'entry', 'entries'), '2 entries');
  });

  test('clockTime handles invalid iso', () => {
    assert.strictEqual(clockTime('bad'), '');
  });
});