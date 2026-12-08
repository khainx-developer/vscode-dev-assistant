import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { createBridge } from './bridge';

function installDom() {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="boot-data"></div></body></html>', {
    url: 'https://test.local/',
  });
  let apiCalls = 0;
  const api = () => {
    apiCalls += 1;
    return {
      postMessage: () => {},
      getState: () => {
        throw new Error('fail');
      },
      setState: () => {},
    };
  };
  (dom.window as unknown as { acquireVsCodeApi: () => unknown }).acquireVsCodeApi = api;
  (globalThis as { acquireVsCodeApi?: () => unknown }).acquireVsCodeApi = api;
  (globalThis as { window?: Window }).window = dom.window as unknown as Window;
  (globalThis as { document?: Document }).document = dom.window.document;
  return { dom, apiCalls: () => apiCalls };
}

test('acquireVsCodeApi is called once across createBridge calls', () => {
  const { dom, apiCalls } = installDom();
  try {
    const a = createBridge();
    const b = createBridge();
    a.post({ command: 'session.ready' });
    b.post({ command: 'session.ready' });
    assert.strictEqual(apiCalls(), 1);
  } finally {
    dom.window.close();
  }
});

test('onMessage ignores invalid commands and unsubscribe works', () => {
  const { dom } = installDom();
  try {
    const bridge = createBridge();
    let hits = 0;
    const off = bridge.onMessage((message) => {
      if (message.command === 'ok') hits += 1;
    });
    dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: { command: 1 } }));
    dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: { command: 'ok' } }));
    off();
    dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: { command: 'ok' } }));
    assert.strictEqual(hits, 1);
  } finally {
    dom.window.close();
  }
});

test('loadUiState returns defaults when getState throws', () => {
  const { dom } = installDom();
  try {
    const bridge = createBridge();
    const ui = bridge.loadUiState({ tab: 'home' as const, toolQuery: '' });
    assert.deepEqual(ui, { tab: 'home', toolQuery: '' });
    const boot = bridge.readBootData<{ tools: string[] }>();
    assert.deepEqual(boot, {});
  } finally {
    dom.window.close();
  }
});