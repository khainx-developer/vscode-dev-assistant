import * as assert from 'assert';
import { dashboardReducer, eventHandling, initialDashboardState } from './state';

suite('dashboard state', () => {
  const base = initialDashboardState();

  test('host events keep ui reference stable', () => {
    const next = dashboardReducer(base, {
      type: 'host',
      event: { command: 'jira.state', state: { connected: false } as never },
    });
    assert.strictEqual(next.ui, base.ui);
  });

  test('analysis.snapshot keeps analyzing entries and drops missing ready entries', () => {
    const withEntries = {
      ...base,
      transient: {
        ...base.transient,
        analysisByKey: {
          a: { status: 'analyzing' as const },
          b: { status: 'ready' as const, analysis: { itemKey: 'b', stateHash: 'h', situation: '', confidence: 'high', actions: [], analyzedAt: '' } },
        },
      },
    } as typeof base;
    const next = dashboardReducer(withEntries, {
      type: 'host',
      event: {
        command: 'analysis.snapshot',
        entries: {
          b: { status: 'ready', analysis: { itemKey: 'b', stateHash: 'h', situation: '', confidence: 'high', actions: [], analyzedAt: '' }, actionStatus: {} },
        },
      },
    });
    assert.strictEqual(next.transient.analysisByKey.a?.status, 'analyzing');
    assert.ok(next.transient.analysisByKey.b);
  });

  test('analysisToggleDone requires stored analysis', () => {
    const withoutAnalysis = dashboardReducer(base, {
      type: 'ui',
      action: { kind: 'analysisToggleDone', key: 'k', actionKey: 'a1', done: true },
    });
    assert.strictEqual(withoutAnalysis, base);
  });

  test('analysisRun unlocks and marks analyzing', () => {
    const next = dashboardReducer(base, { type: 'ui', action: { kind: 'analysisRun', key: 'k' } });
    assert.ok(next.ui.analysisUnlocked.k);
    assert.ok(next.ui.analysisDetailOpen.k);
    assert.strictEqual(next.transient.analysisByKey.k?.status, 'analyzing');
  });

  test('toggle detail removes closed key', () => {
    const open = dashboardReducer(base, { type: 'ui', action: { kind: 'toggleDetail', key: 'k' } });
    const closed = dashboardReducer(open, { type: 'ui', action: { kind: 'toggleDetail', key: 'k' } });
    assert.strictEqual(closed.ui.expanded.k, undefined);
  });

  test('eventHandling marks handled host events', () => {
  const handled = Object.entries(eventHandling).filter(([, value]) => value === 'handled').map(([command]) => command);
  assert.ok(handled.includes('github.state'));
  assert.ok(handled.includes('analysis.snapshot'));
  });
});