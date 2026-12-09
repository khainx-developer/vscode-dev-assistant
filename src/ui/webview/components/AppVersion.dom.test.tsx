import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { render } from 'preact';
import { AppVersion } from './AppVersion';

test('app version renders the version in a corner label', () => {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="root"></div></body></html>');
  const root = dom.window.document.getElementById('root')!;
  render(<AppVersion version="0.5.1" />, root);
  assert.strictEqual(root.querySelector('.app-version')?.textContent, 'v0.5.1');
  dom.window.close();
});

test('app version renders nothing without a version', () => {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="root"></div></body></html>');
  const root = dom.window.document.getElementById('root')!;
  render(<AppVersion version="" />, root);
  assert.strictEqual(root.querySelector('.app-version'), null);
  dom.window.close();
});
