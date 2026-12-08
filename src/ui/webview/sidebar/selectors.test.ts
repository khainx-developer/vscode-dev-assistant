import * as assert from 'assert';
import { defaultOpenStep, githubPillKind, jiraPillKind, toolGroups } from './selectors';
import { initialSidebarState } from './state';

suite('sidebar selectors', () => {
  test('defaultOpenStep picks attention or todo', () => {
    const step = defaultOpenStep([
      { id: 'github', title: '', detail: '', state: 'done' },
      { id: 'monitoring', title: '', detail: '', state: 'attention' },
    ] as never);
    assert.strictEqual(step, 'monitoring');
  });

  test('pill kinds cover connection states', () => {
    let state = initialSidebarState();
    state = {
      ...state,
      host: {
        ...state.host,
        status: { github: { kind: 'error' }, jira: { kind: 'error' } } as never,
      },
    };
    assert.strictEqual(githubPillKind(state), 'warn');
    assert.strictEqual(jiraPillKind(state), 'warn');
  });

  test('toolGroups respects category order and filter', () => {
    const tools = [
      { id: 'a', title: 'Alpha', description: '', icon: 'hash', category: 'code', tags: [], needsInput: false, actions: [] },
      { id: 'b', title: 'Beta', description: 'encode', icon: 'hash', category: 'api', tags: [], needsInput: false, actions: [] },
    ] as never;
    const groups = toolGroups(tools, [{ id: 'code', label: 'Code' }, { id: 'api', label: 'API' }], 'encode');
    assert.strictEqual(groups.length, 1);
    assert.strictEqual(groups[0].id, 'api');
  });
});