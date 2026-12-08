import * as esbuild from 'esbuild';
import { JSDOM } from 'jsdom';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';

const ROOT = path.join(__dirname, '..');

const bundleCache = new Map<string, string>();

export interface MountOptions {
  entry?: string;
  boot?: Record<string, unknown>;
  storedState?: Record<string, unknown>;
}

export interface MountResult {
  document: Document;
  window: Window;
  posted: unknown[];
  dispatchHostEvent: (event: unknown) => void;
  getStoredState: () => unknown;
  teardown: () => void;
}

async function bundleEntry(entry: string): Promise<string> {
  const cached = bundleCache.get(entry);
  if (cached) return cached;
  const result = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: ['chrome114'],
    jsx: 'automatic',
    jsxImportSource: 'preact',
    write: false,
    logLevel: 'silent',
    absWorkingDir: ROOT,
    plugins: [
      {
        name: 'css-stub',
        setup(build) {
          build.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'empty' }));
        },
      },
    ],
  });
  const code = result.outputFiles[0]?.text ?? '';
  bundleCache.set(entry, code);
  return code;
}

function resolveSidebarEntry(): string {
  const tsx = path.join(ROOT, 'src', 'ui', 'webview', 'sidebar', 'main.tsx');
  const js = path.join(ROOT, 'src', 'ui', 'webview', 'sidebar', 'main.js');
  if (fs.existsSync(tsx)) return tsx;
  return js;
}

export async function mountSidebar(options: MountOptions = {}): Promise<MountResult> {
  const entry = options.entry ?? resolveSidebarEntry();
  const code = await bundleEntry(entry);
  const bootJson = JSON.stringify(options.boot ?? {});
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><div id="app"></div><script type="application/json" id="boot-data">${bootJson}</script></body></html>`,
    {
      url: 'https://vscode-webview.test/',
      pretendToBeVisual: true,
      runScripts: 'outside-only',
    },
  );
  const win = dom.window as unknown as Window & {
    acquireVsCodeApi: () => {
      postMessage: (message: unknown) => void;
      getState: () => unknown;
      setState: (state: unknown) => void;
    };
  };
  const posted: unknown[] = [];
  let stored: unknown = options.storedState ?? null;
  win.acquireVsCodeApi = () => ({
    postMessage: (message: unknown) => {
      posted.push(message);
    },
    getState: () => stored,
    setState: (state: unknown) => {
      stored = state;
    },
  });
  const context = dom.getInternalVMContext();
  if (!context) {
    throw new Error('JSDOM VM context unavailable');
  }
  vm.runInContext(code, context);
  await new Promise<void>((resolve) => {
    win.requestAnimationFrame(() => resolve());
  });
  const dispatchHostEvent = (event: unknown) => {
    const MessageEventCtor = (dom.window as unknown as { MessageEvent: typeof MessageEvent }).MessageEvent;
    win.dispatchEvent(new MessageEventCtor('message', { data: event }));
  };
  return {
    document: dom.window.document,
    window: win,
    posted,
    dispatchHostEvent,
    getStoredState: () => stored,
    teardown: () => dom.window.close(),
  };
}