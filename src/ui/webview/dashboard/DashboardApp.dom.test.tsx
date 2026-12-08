import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { render } from 'preact';
import { createStore } from '../shared/store';
import { DashboardApp } from './DashboardApp';
import { dashboardReducer, initialDashboardState } from './state';

test('host push keeps expanded card element stable', async () => {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="app"></div></body></html>', {
    url: 'https://test.local/',
    pretendToBeVisual: true,
  });
  (globalThis as { window?: Window }).window = dom.window as unknown as Window;
  (globalThis as { document?: Document }).document = dom.window.document;
  const posted: unknown[] = [];
  const bridge = {
    post: (message: unknown) => posted.push(message),
    onMessage: () => () => {},
    loadUiState: <T extends object>(defaults: T) => defaults,
    saveUiState: () => {},
    readBootData: <T extends object>() => ({} as Partial<T>),
  };
  const store = createStore(dashboardReducer, {
    ...initialDashboardState(),
    ui: { ...initialDashboardState().ui, expanded: { 'k1': true } },
  });
  const root = dom.window.document.getElementById('app')!;
  render(<DashboardApp store={store} bridge={bridge as never} />, root);
  const before = dom.window.document.querySelector('article');
  store.dispatch({
    type: 'host',
    event: { command: 'github.state', state: { monitoredRepos: [], monitoredAuthors: [] } as never },
  });
  await new Promise((resolve) => dom.window.requestAnimationFrame(resolve));
  const after = dom.window.document.querySelector('article');
  assert.strictEqual(before, after);
  render(null, root);
  dom.window.close();
});