import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { htmlToText } from './htmlToText';

test('htmlToText strips scripts and normalizes breaks', async () => {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
  const win = dom.window;
  (globalThis as { window?: Window }).window = win as unknown as Window;
  (globalThis as { document?: Document }).document = win.document;
  (globalThis as { DOMParser: typeof DOMParser }).DOMParser = win.DOMParser;
  (globalThis as { Node: typeof Node }).Node = win.Node as unknown as typeof Node;
  const text = htmlToText('<script>x</script><style>y</style><p>a</p><br/>b<div>c</div>');
  assert.ok(!text.includes('x'));
  assert.match(text, /a/);
  assert.match(text, /b/);
  dom.window.close();
});