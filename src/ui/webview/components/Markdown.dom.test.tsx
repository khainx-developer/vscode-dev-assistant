import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { render } from 'preact';
import { Markdown } from './Markdown';

test('Markdown escapes script payloads', () => {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="root"></div></body></html>');
  const root = dom.window.document.getElementById('root')!;
  render(<Markdown source="<script>alert(1)</script>" />, root);
  assert.strictEqual(root.querySelectorAll('script').length, 0);
  dom.window.close();
});