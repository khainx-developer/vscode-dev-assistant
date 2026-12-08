import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mountSidebar } from '../testing/harness';

function readyStatus() {
  return {
    command: 'session.status',
    status: {
      github: { kind: 'signedIn', user: 'alice' },
      jira: { kind: 'disconnected' },
      dashboard: { kind: 'ready', messages: [] },
      setup: {
        completed: 2,
        required: 4,
        steps: [
          { id: 'github', title: 'GitHub', detail: '', state: 'done' },
          { id: 'monitoring', title: 'Monitoring', detail: '', state: 'todo' },
          { id: 'jira', title: 'Jira', detail: '', state: 'optional' },
          { id: 'ai', title: 'AI', detail: '', state: 'optional' },
        ],
      },
      notificationsEnabled: true,
      monitoringEnabled: true,
      monitoringManuallyEnabled: true,
      isRefreshing: false,
    },
  };
}

function signedInGithub() {
  return {
    command: 'github.state',
    state: {
      me: 'alice',
      monitoredRepos: [],
      monitoredAuthors: [],
      pendingOperations: {},
    },
  };
}

function typeInput(input: HTMLInputElement, value: string) {
  const view = input.ownerDocument.defaultView;
  if (!view) return;
  const setter = Object.getOwnPropertyDescriptor(view.HTMLInputElement.prototype, 'value')?.set;
  setter?.call(input, value);
  input.dispatchEvent(new view.Event('input', { bubbles: true }));
}

async function openMonitoring(mount: Awaited<ReturnType<typeof mountSidebar>>) {
  mount.dispatchHostEvent(readyStatus());
  mount.dispatchHostEvent(signedInGithub());
  await new Promise((resolve) => mount.window.requestAnimationFrame(resolve));
  mount.document.getElementById('tab-setup')?.click();
  await new Promise((resolve) => mount.window.requestAnimationFrame(resolve));
}

test('ghRepo Enter posts github.addRepo', async () => {
  const mount = await mountSidebar({ boot: { tools: [], toolCategories: [] } });
  try {
    await openMonitoring(mount);
    const input = mount.document.getElementById('ghRepo') as HTMLInputElement;
    assert.ok(input);
    typeInput(input, 'acme/widgets');
    const addButton = mount.document.getElementById('ghRepo')
      ?.parentElement?.querySelector('button.secondary') as HTMLButtonElement | null;
    addButton?.click();
    await new Promise((resolve) => mount.window.requestAnimationFrame(resolve));
    const posted = mount.posted.find((message) => (message as { command?: string }).command === 'github.addRepo');
    assert.ok(posted);
    assert.deepEqual((posted as { value: string }).value, 'acme/widgets');
  } finally {
    mount.teardown();
  }
});

test('github.addResult error and success clear repo field', async () => {
  const mount = await mountSidebar({ boot: { tools: [], toolCategories: [] } });
  try {
    await openMonitoring(mount);
    const input = mount.document.getElementById('ghRepo') as HTMLInputElement;
    typeInput(input, 'bad/repo');
    mount.dispatchHostEvent({ command: 'github.addResult', kind: 'repo', ok: false, reason: 'Not found' });
    await new Promise((resolve) => mount.window.requestAnimationFrame(resolve));
    assert.match(mount.document.body.textContent || '', /Not found/);
    mount.dispatchHostEvent({ command: 'github.addResult', kind: 'repo', ok: true });
    await new Promise((resolve) => mount.window.requestAnimationFrame(resolve));
    const nextInput = mount.document.getElementById('ghRepo') as HTMLInputElement;
    assert.strictEqual(nextInput.value, '');
  } finally {
    mount.teardown();
  }
});

test('tab ArrowRight moves focus', async () => {
  const mount = await mountSidebar({ boot: { tools: [], toolCategories: [] } });
  try {
    mount.dispatchHostEvent(readyStatus());
    const homeTab = mount.document.getElementById('tab-home') as HTMLButtonElement;
    homeTab.focus();
    homeTab.dispatchEvent(new (mount.window as Window & typeof globalThis).KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await new Promise((resolve) => mount.window.requestAnimationFrame(resolve));
    assert.strictEqual(mount.document.activeElement?.id, 'tab-tools');
  } finally {
    mount.teardown();
  }
});

test('persisted ui restores tab and filter', async () => {
  const mount = await mountSidebar({
    boot: { tools: [], toolCategories: [] },
    storedState: { tab: 'tools', openStep: null, toolQuery: 'json', toolCollapsed: {} },
  });
  try {
    mount.dispatchHostEvent(readyStatus());
    await new Promise((resolve) => mount.window.requestAnimationFrame(resolve));
    const filter = mount.document.getElementById('toolQuery') as HTMLInputElement;
    assert.strictEqual(filter?.value, 'json');
    mount.document.getElementById('tab-setup')?.click();
    await new Promise((resolve) => mount.window.requestAnimationFrame(resolve));
    assert.ok(mount.getStoredState());
    assert.strictEqual((mount.getStoredState() as { tab: string }).tab, 'setup');
  } finally {
    mount.teardown();
  }
});