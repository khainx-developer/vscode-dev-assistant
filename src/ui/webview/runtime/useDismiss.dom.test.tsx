import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { useRef } from 'preact/hooks';
import { useDismiss } from './useDismiss';

function Probe({ active, onDismiss }: { active: boolean; onDismiss: () => void }) {
  const anchor = useRef<HTMLDivElement>(null);
  useDismiss(active, onDismiss, anchor);
  return (
    <div>
      <div ref={anchor}>
        <button type="button">inside</button>
      </div>
      <button type="button" id="outside">
        outside
      </button>
    </div>
  );
}

test('useDismiss handles Escape', async () => {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div id="root"></div></body></html>');
  (globalThis as { window?: Window }).window = dom.window as unknown as Window;
  (globalThis as { document?: Document }).document = dom.window.document;
  let count = 0;
  await act(async () => {
    render(<Probe active onDismiss={() => { count += 1; }} />, dom.window.document.getElementById('root')!);
  });
  dom.window.document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.strictEqual(count, 1);
  dom.window.close();
});