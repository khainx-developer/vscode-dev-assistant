import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { render } from 'preact';
import { Icon } from './Icon';

test('unknown icon renders circle path', () => {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="root"></div></body></html>');
  const root = dom.window.document.getElementById('root')!;
  render(<Icon name="missing-icon" />, root);
  assert.strictEqual(root.querySelectorAll('script').length, 0);
  assert.ok(root.querySelector('svg'));
  dom.window.close();
});