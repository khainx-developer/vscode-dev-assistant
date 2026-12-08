import * as assert from 'assert';
import { eventHandling, initialSidebarState, sidebarReducer } from './state';

suite('sidebar state', () => {
  const base = initialSidebarState();

  test('host events keep ui reference stable', () => {
    const next = sidebarReducer(base, {
      type: 'host',
      event: { command: 'github.state', state: { monitoredRepos: [] } as never },
    });
    assert.strictEqual(next.ui, base.ui);
  });

  test('github.addResult sets repo error and resets form on success', () => {
    const fail = sidebarReducer(base, {
      type: 'host',
      event: { command: 'github.addResult', kind: 'repo', ok: false, reason: 'nope' },
    });
    assert.strictEqual(fail.transient.errors.repo, 'nope');
    const ok = sidebarReducer(fail, {
      type: 'host',
      event: { command: 'github.addResult', kind: 'repo', ok: true },
    });
    assert.strictEqual(ok.transient.errors.repo, '');
    assert.strictEqual(ok.transient.formReset.ghRepo, 1);
  });

  test('jira query results clear editing on success', () => {
    const editing = {
      ...base,
      transient: { ...base.transient, editingQuery: 'Old', errors: { ...base.transient.errors, jql: 'x' } },
    };
    const next = sidebarReducer(editing, {
      type: 'host',
      event: { command: 'jira.queryResult', ok: true },
    });
    assert.strictEqual(next.transient.editingQuery, null);
    assert.strictEqual(next.transient.errors.jql, '');
    assert.strictEqual(next.transient.formReset.jqlLabel, 1);
  });

  test('editQuery and cancelEdit bump jql reset tokens', () => {
    const edit = sidebarReducer(base, { type: 'ui', action: { kind: 'editQuery', label: 'Q' } });
    assert.strictEqual(edit.transient.formReset.jqlLabel, 1);
    const cancel = sidebarReducer(edit, { type: 'ui', action: { kind: 'cancelEdit' } });
    assert.strictEqual(cancel.transient.formReset.jqlLabel, 2);
  });

  test('nav.showTab updates tab and setup step', () => {
    const next = sidebarReducer(base, {
      type: 'host',
      event: { command: 'nav.showTab', tab: 'setup', step: 'jira' },
    });
    assert.strictEqual(next.ui.tab, 'setup');
    assert.strictEqual(next.ui.openStep, 'jira');
  });

  test('eventHandling covers host commands', () => {
    assert.strictEqual(eventHandling['github.addResult'], 'handled');
    assert.strictEqual(eventHandling['analysis.snapshot'], 'ignored');
  });
});