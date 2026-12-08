import * as assert from 'assert';
import {
  effectiveTeamFilter,
  githubSignedIn,
  isMine,
  jiraConnected,
  jiraGroups,
  sectionCount,
} from './selectors';
import { initialDashboardState } from './state';

suite('dashboard selectors', () => {
  test('githubSignedIn and jiraConnected', () => {
    let state = initialDashboardState();
    state = {
      ...state,
      host: {
        ...state.host,
        status: {
          ...(state.host.status || {}),
          github: { kind: 'signedOut' },
          jira: { kind: 'disconnected' },
        } as never,
      },
    };
    assert.strictEqual(githubSignedIn(state), false);
    assert.strictEqual(jiraConnected(state), false);

    state = {
      ...state,
      host: {
        ...state.host,
        status: {
          ...(state.host.status || {}),
          github: { kind: 'ready', user: 'alice' },
          jira: { kind: 'ready', siteUrl: 'https://jira.example' },
        } as never,
      },
    };
    assert.strictEqual(githubSignedIn(state), true);
    assert.strictEqual(jiraConnected(state), true);
  });

  test('isMine matches assignee or PR author case-insensitively', () => {
    const state = {
      ...initialDashboardState(),
      host: {
        ...initialDashboardState().host,
        github: { me: 'Alice', monitoredAuthors: [] } as never,
        jira: { currentUser: 'Bob' } as never,
      },
    };
    assert.strictEqual(isMine(state, { key: '1', jiraTask: { assignee: 'bob' } } as never), true);
    assert.strictEqual(isMine(state, { key: '2', pr: { author: 'alice' } } as never), true);
    assert.strictEqual(isMine(state, { key: '3' } as never), false);
  });

  test('jiraGroups resets missing assignee filter and counts total before filtering', () => {
    const state = {
      ...initialDashboardState(),
      host: {
        ...initialDashboardState().host,
        jira: {
          connected: true,
          savedQueries: [{ label: 'Mine', jql: '' }],
          tasksByQuery: { Mine: [{ key: 'A', assignee: 'alice' }, { key: 'B', assignee: 'bob' }] },
        } as never,
      },
      ui: { ...initialDashboardState().ui, jiraFilters: { Mine: 'ghost' } },
    };
    const groups = jiraGroups(state);
    assert.strictEqual(groups[0].filter, '');
    assert.strictEqual(groups[0].total, 2);
    assert.strictEqual(groups[0].tasks.length, 2);
  });

  test('effectiveTeamFilter clears invalid teammate', () => {
    const state = {
      ...initialDashboardState(),
      host: {
        ...initialDashboardState().host,
        github: { monitoredAuthors: [{ username: 'alice', status: 'valid' }] } as never,
      },
      ui: { ...initialDashboardState().ui, teamFilter: 'ghost' },
    };
    assert.strictEqual(effectiveTeamFilter(state), '');
  });

  test('section counts are null when disconnected', () => {
    const state = initialDashboardState();
    assert.strictEqual(sectionCount(state, 'myPrs'), null);
    assert.strictEqual(sectionCount(state, 'jira'), null);
  });
});