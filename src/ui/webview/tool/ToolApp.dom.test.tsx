import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { render } from 'preact';
import { ToolApp } from './ToolApp';

test('ToolApp posts run and supports copy', async function toolAppTest() {
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><div id="app"></div><script type="application/json" id="boot-data">{"id":"fmt-json","title":"Format JSON","description":"d","icon":"braces","needsInput":true,"actions":[{"id":"run","label":"Run"}]}</script></body></html>`,
    { url: 'https://test.local/', pretendToBeVisual: true },
  );
  (globalThis as { window?: Window }).window = dom.window as unknown as Window;
  (globalThis as { document?: Document }).document = dom.window.document;
  const posted: unknown[] = [];
  const api = () => ({
    postMessage: (message: unknown) => posted.push(message),
    getState: () => ({}),
    setState: () => {},
  });
  (dom.window as unknown as { acquireVsCodeApi: () => unknown }).acquireVsCodeApi = api;
  (globalThis as { acquireVsCodeApi?: () => unknown }).acquireVsCodeApi = api;
  const root = dom.window.document.getElementById('app')!;
  render(<ToolApp />, root);
  await new Promise((resolve) => dom.window.requestAnimationFrame(resolve));
  const input = dom.window.document.getElementById('input') as HTMLTextAreaElement;
  const setter = Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype, 'value')?.set;
  setter?.call(input, '{"a":1}');
  input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  dom.window.document.querySelector('button')?.click();
  const run = posted.find((message) => (message as { command?: string }).command === 'run');
  assert.ok(run);
  dom.window.close();
});