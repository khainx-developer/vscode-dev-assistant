import * as assert from 'assert';
import {
  GithubMcpAdapter,
  assertActionsToolAllowed,
  areCiLogsAvailable,
  parseActionsRunId,
  resetGithubMcpAdapterTestState,
} from './githubMcpAdapter';
import type { McpConnectionService } from '../mcp/connectionService';
import type { GitHubSession } from '../../shared/githubTypes';

const SESSION: GitHubSession = { username: 'me', accessToken: 'session-token' };
const REPO = { owner: 'acme', repo: 'widgets' };

// The real MCP SDK's callTool resolves a CallToolResult (`{ content: [{ type, text }] }`), where
// `text` is a JSON-encoded string of the tool's actual payload — never the already-parsed value.
function toolResult(payload: unknown): { content: Array<{ type: string; text: string }> } {
  return { content: [{ type: 'text', text: JSON.stringify(payload) }] };
}

function makeConnectionService(opts: {
  connect?: (serverId: string, callOpts?: unknown) => Promise<void>;
  callTool: (serverId: string, name: string, args: unknown) => Promise<unknown>;
}): { service: McpConnectionService; connectCalls: Array<{ serverId: string; opts?: unknown }> } {
  const connectCalls: Array<{ serverId: string; opts?: unknown }> = [];
  const service = {
    connect: async (serverId: string, callOpts?: unknown) => {
      connectCalls.push({ serverId, opts: callOpts });
      if (opts.connect) {
        await opts.connect(serverId, callOpts);
      }
    },
    callTool: opts.callTool,
  } as unknown as McpConnectionService;
  return { service, connectCalls };
}

function makeListedPullRequest(owner: string, repo: string, number: number): unknown {
  return {
    number,
    title: `PR ${number}`,
    html_url: `https://github.com/${owner}/${repo}/pull/${number}`,
    user: { login: 'author' },
    state: 'open',
    draft: false,
    merged_at: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
  };
}

function makePullRequestComment(id: number): {
  id: number;
  user: { login: string };
  body: string;
  created_at: string;
  html_url: string;
} {
  return {
    id,
    user: { login: `reviewer-${id}` },
    body: `Comment ${id}`,
    created_at: '2026-01-02T02:00:00Z',
    html_url: `https://github.com/acme/widgets/pull/1#issuecomment-${id}`,
  };
}

function emptyReviewThreadsPage(endCursor = ''): {
  review_threads: unknown[];
  totalCount: number;
  pageInfo: { hasNextPage: boolean; hasPreviousPage: boolean; endCursor: string };
} {
  return {
    review_threads: [],
    totalCount: 0,
    pageInfo: { hasNextPage: false, hasPreviousPage: false, endCursor },
  };
}

function makeReviewThreadsPage(
  comments: Array<{
    author: string;
    body: string;
    created_at: string;
    html_url: string;
    path?: string;
    line?: number | null;
  }>,
  pageInfo: { hasNextPage?: boolean; endCursor?: string } = {},
  threadFlags: { is_resolved?: boolean; is_outdated?: boolean } = {},
): unknown {
  return makeReviewThreadsPayload([{
    is_resolved: threadFlags.is_resolved,
    is_outdated: threadFlags.is_outdated,
    comments,
  }], pageInfo);
}

function makeReviewThreadsPayload(
  threads: Array<{
    is_resolved?: boolean;
    is_outdated?: boolean;
    path?: string;
    line?: number | null;
    comments: Array<{
      author: string;
      body: string;
      created_at: string;
      html_url: string;
      path?: string;
      line?: number | null;
    }>;
  }>,
  pageInfo: { hasNextPage?: boolean; endCursor?: string } = {},
): unknown {
  return {
    review_threads: threads.map((thread, index) => ({
      id: `PRRT_${index}`,
      is_resolved: thread.is_resolved ?? false,
      is_outdated: thread.is_outdated ?? false,
      is_collapsed: false,
      path: thread.path,
      line: thread.line,
      comments: thread.comments.map((comment) => ({
        path: comment.path ?? thread.path ?? 'src/app.ts',
        line: comment.line !== undefined ? comment.line : thread.line,
        ...comment,
      })),
      total_count: thread.comments.length,
    })),
    totalCount: threads.length,
    pageInfo: {
      hasNextPage: pageInfo.hasNextPage ?? false,
      hasPreviousPage: false,
      endCursor: pageInfo.endCursor ?? '',
    },
  };
}

suite('GithubMcpAdapter', () => {
  setup(() => {
    resetGithubMcpAdapterTestState();
  });

  test('fetchOpenPullRequests_sessionBearerPath_succeedsWithoutCallingConnect', async () => {
    let connectCount = 0;
    const { service } = makeConnectionService({
      connect: async () => {
        connectCount++;
      },
      callTool: async (_serverId, name) => {
        if (name === 'list_pull_requests') {
          return toolResult([]);
        }
        return toolResult([]);
      },
    });

    await GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION);

    assert.strictEqual(connectCount, 1);
  });

  test('fetchOpenPullRequests_authExpired_triggersExactlyOneConnectAndRetry', async () => {
    let callToolCount = 0;
    const connectCalls: unknown[] = [];
    const service = {
      connect: async (_serverId: string, opts?: unknown) => {
        connectCalls.push(opts);
      },
      callTool: async (_serverId: string, name: string) => {
        callToolCount++;
        if (callToolCount === 1) {
          throw { serverId: 'github', category: 'auth-expired', detail: 'expired' };
        }
        if (name === 'list_pull_requests') {
          return toolResult([]);
        }
        return toolResult([]);
      },
    } as unknown as McpConnectionService;

    await GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION);

    assert.strictEqual(connectCalls.length, 2);
    assert.deepStrictEqual(connectCalls[0], {
      extraHeaders: {
        Authorization: 'Bearer session-token',
        'X-MCP-Toolsets': 'default,actions',
      },
    });
    assert.deepStrictEqual(connectCalls[1], undefined);
  });

  test('assertActionsToolAllowed_permitsReadAllowlist_andThrowsOnWriteTools', () => {
    assert.doesNotThrow(() => assertActionsToolAllowed('get_job_logs'));
    assert.doesNotThrow(() => assertActionsToolAllowed('actions_get'));
    assert.doesNotThrow(() => assertActionsToolAllowed('actions_list'));
    assert.doesNotThrow(() => assertActionsToolAllowed('list_pull_requests'));
    assert.throws(
      () => assertActionsToolAllowed('actions_run_trigger'),
      /actions_run_trigger.*not allowed/,
    );
    assert.throws(
      () => assertActionsToolAllowed('actions_delete'),
      /not allowed/,
    );
  });

  test('parseActionsRunId_readsRunFromDetailsUrl', () => {
    assert.strictEqual(
      parseActionsRunId('https://github.com/acme/web/actions/runs/123456/job/789'),
      '123456',
    );
    assert.strictEqual(
      parseActionsRunId('https://github.com/acme/web/actions/runs/42'),
      '42',
    );
    assert.strictEqual(parseActionsRunId('https://github.com/acme/web/pull/1'), undefined);
    assert.strictEqual(parseActionsRunId(undefined), undefined);
  });

  test('connect_requestsActionsToolset_andFallsBackWhenHeaderRejected', async () => {
    const connectCalls: unknown[] = [];
    let callToolCount = 0;
    const service = {
      connect: async (_serverId: string, opts?: { extraHeaders?: Record<string, string> }) => {
        connectCalls.push(opts);
        if (opts?.extraHeaders?.['X-MCP-Toolsets']) {
          throw { serverId: 'github', category: 'network', detail: 'unknown toolset header' };
        }
      },
      disconnect: async () => undefined,
      callTool: async () => {
        callToolCount += 1;
        return toolResult([]);
      },
    } as unknown as McpConnectionService;

    await GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION);

    assert.strictEqual(connectCalls.length, 2);
    assert.deepStrictEqual(connectCalls[0], {
      extraHeaders: {
        Authorization: 'Bearer session-token',
        'X-MCP-Toolsets': 'default,actions',
      },
    });
    assert.deepStrictEqual(connectCalls[1], {
      extraHeaders: { Authorization: 'Bearer session-token' },
    });
    assert.strictEqual(areCiLogsAvailable(), false);
    assert.strictEqual(callToolCount, 1);

    const logs = await GithubMcpAdapter.getFailedJobLogs(service, SESSION, 'acme', 'widgets', '99');
    assert.deepStrictEqual(logs, {
      ok: false,
      reason: 'unavailable',
      detail: 'actions toolset unavailable',
    });
  });

  test('connect_doesNotMarkToolsetRejected_whenFallbackAlsoFails', async () => {
    const connectCalls: unknown[] = [];
    const service = {
      connect: async (_serverId: string, opts?: { extraHeaders?: Record<string, string> }) => {
        connectCalls.push(opts);
        throw { serverId: 'github', category: 'network', detail: 'boom' };
      },
      disconnect: async () => undefined,
      callTool: async () => toolResult([]),
    } as unknown as McpConnectionService;

    await assert.rejects(
      () => GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION),
    );
    assert.strictEqual(connectCalls.length, 2);
    assert.strictEqual(areCiLogsAvailable(), true);
  });

  test('getCheckRuns_mapsNameDetailsUrlAndSummary', async () => {
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        const typedArgs = args as Record<string, unknown>;
        if (name === 'pull_request_read' && typedArgs.method === 'get_check_runs') {
          return toolResult({
            total_count: 1,
            check_runs: [{
              name: 'test',
              status: 'completed',
              conclusion: 'failure',
              details_url: 'https://github.com/acme/widgets/actions/runs/99/job/1',
              output: { summary: '2 failed' },
            }],
          });
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const runs = await GithubMcpAdapter.getCheckRuns(service, SESSION, 'acme', 'widgets', 42);
    assert.deepStrictEqual(runs, [{
      name: 'test',
      status: 'completed',
      conclusion: 'failure',
      detailsUrl: 'https://github.com/acme/widgets/actions/runs/99/job/1',
      summary: '2 failed',
    }]);
  });

  test('getFailedJobLogs_callsAllowlistedTool_withFailedOnlyAndTail', async () => {
    const toolCalls: Array<{ name: string; args: Record<string, unknown> }> = [];
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        toolCalls.push({ name, args: args as Record<string, unknown> });
        if (name === 'get_job_logs') {
          return toolResult({
            failed_jobs: 1,
            logs: [{
              job_id: 7,
              job_name: 'test',
              logs_content: 'Failed CancelBooking_NotOwner_Throws',
            }],
          });
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const logs = await GithubMcpAdapter.getFailedJobLogs(service, SESSION, 'acme', 'widgets', '123456');

    assert.deepStrictEqual(toolCalls, [{
      name: 'get_job_logs',
      args: {
        owner: 'acme',
        repo: 'widgets',
        run_id: 123456,
        failed_only: true,
        return_content: true,
        tail_lines: 2000,
      },
    }]);
    assert.deepStrictEqual(logs, {
      ok: true,
      logs: [{
        jobId: 7,
        jobName: 'test',
        content: 'Failed CancelBooking_NotOwner_Throws',
      }],
    });
    assert.strictEqual(
      parseActionsRunId('https://github.com/acme/widgets/actions/runs/123456/job/7'),
      '123456',
    );
  });

  test('getFailedJobLogs_logsTypedReason_onError', async () => {
    const lines: string[] = [];
    const { service } = makeConnectionService({
      callTool: async (_serverId, name) => {
        if (name === 'get_job_logs') {
          throw { serverId: 'github', category: 'rate-limited', detail: 'slow down' };
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.getFailedJobLogs(
      service,
      SESSION,
      'acme',
      'widgets',
      '55',
      (line) => lines.push(line),
    );

    assert.deepStrictEqual(result, {
      ok: false,
      reason: 'rate-limited',
      detail: 'slow down',
    });
    assert.ok(lines.some((line) => line.includes('getFailedJobLogs rate-limited')));
    assert.ok(lines.some((line) => line.includes('run 55')));
  });

  test('fetchOpenPullRequests_mapsMultiplePrs_includesDraftsAndAttachesLabelColors', async () => {
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        const typedArgs = args as Record<string, unknown>;
        if (name === 'list_pull_requests') {
          return toolResult([
            {
              number: 1,
              title: 'Add feature',
              head: { ref: 'feature/PROJ-123-add-feature', sha: 'abc123def' },
              html_url: 'https://github.com/acme/widgets/pull/1',
              user: { login: 'alice' },
              state: 'open',
              draft: false,
              merged_at: null,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-02T00:00:00Z',
              labels: [{ name: 'bug' }],
              requested_reviewers: [{ login: 'bob' }],
            },
            {
              number: 2,
              title: 'Draft PR',
              html_url: 'https://github.com/acme/widgets/pull/2',
              user: { login: 'carol' },
              state: 'open',
              draft: true,
              merged_at: null,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-01T00:00:00Z',
              labels: [],
              requested_reviewers: [],
            },
          ]);
        }
        if (name === 'pull_request_read') {
          if (typedArgs.method === 'get') {
            return toolResult({ mergeable: true });
          }
          if (typedArgs.method === 'get_reviews') {
            return toolResult([{
              user: { login: 'dave' },
              state: 'APPROVED',
              submitted_at: '2026-01-02T01:00:00Z',
              body: '## Open issues\n- High: fix null check in upload.ts',
              html_url: 'https://github.com/acme/widgets/pull/1#pullrequestreview-1',
            }]);
          }
          if (typedArgs.method === 'get_comments') {
            return toolResult([{ id: 10, user: { login: 'erin' }, body: 'Looks good to me', created_at: '2026-01-02T02:00:00Z', html_url: 'https://github.com/acme/widgets/pull/1#issuecomment-10' }]);
          }
          if (typedArgs.method === 'get_review_comments') {
            return toolResult(emptyReviewThreadsPage());
          }
          if (typedArgs.method === 'get_check_runs') {
            // Real shape is `{total_count, check_runs: [...]}`, not a bare array.
            return toolResult({
              total_count: 1,
              check_runs: [{ name: 'build', status: 'completed', conclusion: 'success' }],
            });
          }
        }
        if (name === 'get_label') {
          return toolResult({ color: 'ff0000' });
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION);

    assert.strictEqual(result.length, 2);
    assert.strictEqual(result[0].number, 1);
    assert.strictEqual(result[0].draft, false);
    assert.strictEqual(result[0].headRef, 'feature/PROJ-123-add-feature');
    assert.strictEqual(result[0].headSha, 'abc123def');
    assert.strictEqual(result[0].mergeable, 'MERGEABLE');
    assert.deepStrictEqual(result[0].labels, [{ name: 'bug', color: 'ff0000' }]);
    assert.strictEqual(result[0].checkStatus, 'SUCCESS');
    assert.deepStrictEqual(result[0].checkConclusions, { build: 'success' });
    assert.strictEqual(result[0].unresolvedThreadCount, 0);
    assert.deepStrictEqual(result[0].reviews, [{
      author: 'dave',
      state: 'APPROVED',
      submittedAt: '2026-01-02T01:00:00Z',
      body: '## Open issues\n- High: fix null check in upload.ts',
      url: 'https://github.com/acme/widgets/pull/1#pullrequestreview-1',
    }]);
    assert.strictEqual(result[0].comments[0].author, 'erin');
    assert.deepStrictEqual(result[0].requestedReviewers, ['bob']);
    assert.strictEqual(result[1].number, 2);
    assert.strictEqual(result[1].draft, true);
  });

  test('fetchOpenPullRequests_fillsHeadRefFromDetail_whenListOmitsHead', async () => {
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        const typedArgs = args as Record<string, unknown>;
        if (name === 'list_pull_requests') {
          return toolResult([{
            number: 7,
            title: 'Implement feature',
            html_url: 'https://github.com/acme/widgets/pull/7',
            user: { login: 'alice' },
            state: 'open',
            draft: false,
            merged_at: null,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-02T00:00:00Z',
            labels: [],
            requested_reviewers: [],
          }]);
        }
        if (name === 'pull_request_read') {
          if (typedArgs.method === 'get') {
            return toolResult({ mergeable: true, head: { ref: 'feature/PROJ-99-from-detail' } });
          }
          if (typedArgs.method === 'get_check_runs') {
            return toolResult({ total_count: 0, check_runs: [] });
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION);

    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].headRef, 'feature/PROJ-99-from-detail');
  });

  test('fetchOpenPullRequests_getComments_pagesFromOneUntilShortPage', async () => {
    const repo = { owner: 'comment-pages', repo: 'short-page' };
    const pageOne = Array.from({ length: 100 }, (_, index) => makePullRequestComment(index + 1));
    const commentCalls: unknown[] = [];
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 101)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') {
            commentCalls.push(args);
            return toolResult(typedArgs.page === 1 ? pageOne : []);
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.deepStrictEqual(commentCalls, [
      { owner: repo.owner, repo: repo.repo, pullNumber: 101, method: 'get_comments', page: 1, perPage: 100 },
      { owner: repo.owner, repo: repo.repo, pullNumber: 101, method: 'get_comments', page: 2, perPage: 100 },
    ]);
    assert.strictEqual(result[0].comments.length, 100);
  });

  test('fetchOpenPullRequests_getComments_concatenatesInOrder', async () => {
    const repo = { owner: 'comment-pages', repo: 'order' };
    const pageOne = Array.from({ length: 100 }, (_, index) => makePullRequestComment(index + 1));
    const pageTwo = [makePullRequestComment(101), makePullRequestComment(102)];
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 102)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') {
            return toolResult(typedArgs.page === 1 ? pageOne : pageTwo);
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.deepStrictEqual(
      result[0].comments.map((comment) => comment.id),
      Array.from({ length: 102 }, (_, index) => String(index + 1)),
    );
  });

  test('fetchOpenPullRequests_getComments_mapsAuthorLogin', async () => {
    const repo = { owner: 'comment-pages', repo: 'author-login' };
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 103)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') {
            return toolResult([{
              ...makePullRequestComment(103),
              user: { login: 'reviewer-login' },
            }]);
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.strictEqual(result[0].comments[0].author, 'reviewer-login');
  });

  test('fetchOpenPullRequests_getComments_emptyPageStops', async () => {
    const repo = { owner: 'comment-pages', repo: 'empty-page' };
    const commentPages: unknown[] = [];
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 104)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') {
            commentPages.push(typedArgs.page);
            return toolResult([]);
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.deepStrictEqual(commentPages, [1]);
    assert.deepStrictEqual(result[0].comments, []);
  });

  test('fetchOpenPullRequests_preservesReviewBodies_andStillMergesComments', async () => {
    const repo = { owner: 'comment-pages', repo: 'review-body' };
    const overviewBody = [
      '## Copilot review',
      '### Open issues',
      '- High: null deref in upload.ts',
      '- Medium: missing test for retry',
    ].join('\n');
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 210)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_reviews') {
            return toolResult([
              {
                user: { login: 'copilot-pull-request-reviewer' },
                state: 'COMMENTED',
                submitted_at: '2026-01-02T01:00:00Z',
                body: overviewBody,
                html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/210#pullrequestreview-9`,
              },
              {
                user: { login: 'dave' },
                state: 'APPROVED',
                submitted_at: '2026-01-02T01:30:00Z',
                body: '',
              },
            ]);
          }
          if (typedArgs.method === 'get_comments') {
            return toolResult([{
              id: 22,
              user: { login: 'me' },
              body: 'Conversation reply',
              created_at: '2026-01-02T02:00:00Z',
              html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/210#issuecomment-22`,
            }]);
          }
          if (typedArgs.method === 'get_review_comments') {
            return toolResult(makeReviewThreadsPage([{
              author: 'alice',
              body: 'Inline nit',
              created_at: '2026-01-02T02:30:00Z',
              html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/210#discussion_r11`,
              path: 'src/upload.ts',
              line: 40,
            }]));
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.deepStrictEqual(result[0].reviews, [
      {
        author: 'copilot-pull-request-reviewer',
        state: 'COMMENTED',
        submittedAt: '2026-01-02T01:00:00Z',
        body: overviewBody,
        url: `https://github.com/${repo.owner}/${repo.repo}/pull/210#pullrequestreview-9`,
      },
      {
        author: 'dave',
        state: 'APPROVED',
        submittedAt: '2026-01-02T01:30:00Z',
        body: '',
      },
    ]);
    assert.deepStrictEqual(
      result[0].comments.map((comment) => ({
        id: comment.id,
        author: comment.author,
        body: comment.body,
        path: comment.path,
        line: comment.line,
      })),
      [
        {
          id: '22',
          author: 'me',
          body: 'Conversation reply',
          path: undefined,
          line: undefined,
        },
        {
          id: `https://github.com/${repo.owner}/${repo.repo}/pull/210#discussion_r11`,
          author: 'alice',
          body: 'Inline nit',
          path: 'src/upload.ts',
          line: 40,
        },
      ],
    );
  });

  test('fetchOpenPullRequests_mergesConversationAndInlineReviewComments', async () => {
    const repo = { owner: 'comment-pages', repo: 'inline-merge' };
    const reviewCalls: unknown[] = [];
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 200)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') {
            return toolResult([{
              id: 10,
              user: { login: 'me' },
              body: 'Thanks for reviewing',
              created_at: '2026-01-02T02:00:00Z',
              html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/200#issuecomment-10`,
            }]);
          }
          if (typedArgs.method === 'get_review_comments') {
            reviewCalls.push(args);
            if (typedArgs.after === 'cursor-1') {
              return toolResult(makeReviewThreadsPage([{
                author: 'reviewer',
                body: 'Please fix this line',
                created_at: '2026-01-02T03:00:00Z',
                html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/200#discussion_r99`,
              }]));
            }
            return toolResult(makeReviewThreadsPage([{
              author: 'alice',
              body: 'Nit: rename this',
              created_at: '2026-01-02T02:30:00Z',
              html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/200#discussion_r88`,
            }], { hasNextPage: true, endCursor: 'cursor-1' }));
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.deepStrictEqual(
      result[0].comments.map((comment) => ({ id: comment.id, author: comment.author, body: comment.body })),
      [
        { id: '10', author: 'me', body: 'Thanks for reviewing' },
        {
          id: `https://github.com/${repo.owner}/${repo.repo}/pull/200#discussion_r88`,
          author: 'alice',
          body: 'Nit: rename this',
        },
        {
          id: `https://github.com/${repo.owner}/${repo.repo}/pull/200#discussion_r99`,
          author: 'reviewer',
          body: 'Please fix this line',
        },
      ],
    );
    assert.deepStrictEqual(reviewCalls, [
      { owner: repo.owner, repo: repo.repo, pullNumber: 200, method: 'get_review_comments', perPage: 100 },
      {
        owner: repo.owner,
        repo: repo.repo,
        pullNumber: 200,
        method: 'get_review_comments',
        perPage: 100,
        after: 'cursor-1',
      },
    ]);
  });

  test('fetchOpenPullRequests_getComments_failureUsesExistingErrorPath', async () => {
    const repo = { owner: 'comment-pages', repo: 'failure' };
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 105)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') {
            throw { serverId: 'github', category: 'network', detail: 'comments unavailable' };
          }
          if (typedArgs.method === 'get_review_comments') {
            return toolResult(emptyReviewThreadsPage());
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    await assert.rejects(
      GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION),
      (error: { status?: number; message?: string }) => {
        assert.strictEqual(error.status, 0);
        assert.strictEqual(error.message, 'comments unavailable');
        return true;
      },
    );
  });

  test('fetchOpenPullRequests_reviewCommentsFailure_keepsConversationComments', async () => {
    const repo = { owner: 'comment-pages', repo: 'review-fail' };
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 201)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') {
            return toolResult([{
              id: 42,
              user: { login: 'reviewer' },
              body: 'Conversation still available',
              created_at: '2026-01-02T02:00:00Z',
              html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/201#issuecomment-42`,
            }]);
          }
          if (typedArgs.method === 'get_review_comments') {
            throw { serverId: 'github', category: 'network', detail: 'review comments unavailable' };
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.deepStrictEqual(
      result[0].comments.map((comment) => ({ id: comment.id, author: comment.author, body: comment.body })),
      [{ id: '42', author: 'reviewer', body: 'Conversation still available' }],
    );
  });

  test('fetchOpenPullRequests_skipsResolvedAndOutdatedReviewThreads', async () => {
    const repo = { owner: 'comment-pages', repo: 'resolved-threads' };
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 202)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') {
            return toolResult([{
              id: 11,
              user: { login: 'me' },
              body: 'Conversation comment',
              created_at: '2026-01-02T02:00:00Z',
              html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/202#issuecomment-11`,
            }]);
          }
          if (typedArgs.method === 'get_review_comments') {
            return toolResult(makeReviewThreadsPayload([
              {
                is_resolved: true,
                comments: [{
                  author: 'alice',
                  body: 'Resolved nit',
                  created_at: '2026-01-02T02:10:00Z',
                  html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/202#discussion_r1`,
                }],
              },
              {
                is_outdated: true,
                comments: [{
                  author: 'bob',
                  body: 'Outdated suggestion',
                  created_at: '2026-01-02T02:20:00Z',
                  html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/202#discussion_r2`,
                }],
              },
              {
                path: 'src/upload.ts',
                line: 42,
                comments: [{
                  author: 'carol',
                  body: 'Open review comment',
                  created_at: '2026-01-02T03:00:00Z',
                  html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/202#discussion_r3`,
                  path: 'src/upload.ts',
                  line: 42,
                }],
              },
            ]));
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.strictEqual(result[0].unresolvedThreadCount, 1);
    assert.deepStrictEqual(
      result[0].comments.map((comment) => ({
        id: comment.id,
        author: comment.author,
        body: comment.body,
        path: comment.path,
        line: comment.line,
      })),
      [
        { id: '11', author: 'me', body: 'Conversation comment', path: undefined, line: undefined },
        {
          id: `https://github.com/${repo.owner}/${repo.repo}/pull/202#discussion_r3`,
          author: 'carol',
          body: 'Open review comment',
          path: 'src/upload.ts',
          line: 42,
        },
      ],
    );
  });

  test('fetchOpenPullRequests_reviewComments_stopsOnNonProgressingCursor', async () => {
    const repo = { owner: 'comment-pages', repo: 'stuck-cursor' };
    let reviewCalls = 0;
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        if (name === 'list_pull_requests') {
          return toolResult([makeListedPullRequest(repo.owner, repo.repo, 203)]);
        }
        if (name === 'pull_request_read') {
          const typedArgs = args as Record<string, unknown>;
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_comments') return toolResult([]);
          if (typedArgs.method === 'get_review_comments') {
            reviewCalls += 1;
            return toolResult(makeReviewThreadsPage([{
              author: 'reviewer',
              body: reviewCalls === 1 ? 'First page' : 'Should not fetch forever',
              created_at: '2026-01-02T03:00:00Z',
              html_url: `https://github.com/${repo.owner}/${repo.repo}/pull/203#discussion_r${reviewCalls}`,
            }], { hasNextPage: true, endCursor: 'stuck-cursor' }));
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.strictEqual(reviewCalls, 2);
    assert.deepStrictEqual(
      result[0].comments.map((comment) => comment.body),
      ['First page', 'Should not fetch forever'],
    );
  });

  test('fetchOpenPullRequests_unchangedPrs_reusesMetadataAndLabelColors', async () => {
    const calls = new Map<string, number>();
    const countCall = (key: string) => calls.set(key, (calls.get(key) ?? 0) + 1);
    const repo = { owner: 'cache-tests', repo: 'unchanged-pr' };
    let updatedAt = '2026-01-02T00:00:00Z';
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        const typedArgs = args as Record<string, unknown>;
        countCall(name === 'pull_request_read' ? String(typedArgs.method) : name);
        if (name === 'list_pull_requests') {
          return toolResult([{
            number: 937,
            title: 'Unchanged PR',
            html_url: 'https://github.com/cache-tests/unchanged-pr/pull/937',
            user: { login: 'alice' },
            state: 'open',
            draft: false,
            merged_at: null,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: updatedAt,
            labels: [{ name: 'stable-label' }],
          }]);
        }
        if (name === 'pull_request_read') {
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_check_runs') return toolResult([]);
          return toolResult([]);
        }
        if (name === 'get_label') return toolResult({ color: 'abcdef' });
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);
    await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);
    updatedAt = '2026-01-03T00:00:00Z';
    await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.strictEqual(calls.get('list_pull_requests'), 3);
    assert.strictEqual(calls.get('get'), 2);
    assert.strictEqual(calls.get('get_reviews'), 2);
    assert.strictEqual(calls.get('get_comments'), 2);
    assert.strictEqual(calls.get('get_review_comments'), 2);
    assert.strictEqual(calls.get('get_check_runs'), 3);
    assert.strictEqual(calls.get('get_label'), 1);
  });

  test('fetchOpenPullRequests_concurrentSameRepo_sharesRequestBatch', async () => {
    let listCalls = 0;
    const repo = { owner: 'cache-tests', repo: 'concurrent-refresh' };
    const { service } = makeConnectionService({
      callTool: async () => {
        listCalls++;
        return toolResult([]);
      },
    });

    const results = await Promise.all([
      GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION),
      GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION),
    ]);

    assert.deepStrictEqual(results, [[], []]);
    assert.strictEqual(listCalls, 1);
  });

  test('fetchOpenPullRequests_boundsConcurrentToolCalls', async () => {
    let activeCalls = 0;
    let maxActiveCalls = 0;
    const repo = { owner: 'cache-tests', repo: 'bounded-calls' };
    const pullRequests = Array.from({ length: 8 }, (_, index) => ({
      number: 950 + index,
      title: `PR ${index}`,
      html_url: `https://github.com/cache-tests/bounded-calls/pull/${950 + index}`,
      user: { login: 'alice' },
      state: 'open' as const,
      draft: false,
      merged_at: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: `2026-01-02T00:00:0${index}Z`,
    }));
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        activeCalls++;
        maxActiveCalls = Math.max(maxActiveCalls, activeCalls);
        try {
          await new Promise<void>((resolve) => setTimeout(resolve, 2));
          if (name === 'list_pull_requests') return toolResult(pullRequests);
          if (name === 'pull_request_read') {
            const method = (args as Record<string, unknown>).method;
            return method === 'get' ? toolResult({ mergeable: true }) : toolResult([]);
          }
          throw new Error(`unexpected tool call: ${name}`);
        } finally {
          activeCalls--;
        }
      },
    });

    await GithubMcpAdapter.fetchOpenPullRequests(service, repo, SESSION);

    assert.ok(maxActiveCalls > 1);
    assert.ok(maxActiveCalls <= 4);
  });

  test('validateRepo_found_returnsTrue', async () => {
    const { service } = makeConnectionService({ callTool: async () => toolResult([]) });
    assert.strictEqual(await GithubMcpAdapter.validateRepo(service, REPO, SESSION), true);
  });

  test('validateRepo_notFound_returnsFalse', async () => {
    const { service } = makeConnectionService({
      callTool: async () => {
        throw { serverId: 'github', category: 'invalid-entry', detail: 'Not found' };
      },
    });
    assert.strictEqual(await GithubMcpAdapter.validateRepo(service, REPO, SESSION), false);
  });

  test('validateAuthor_found_returnsTrue', async () => {
    const { service } = makeConnectionService({
      callTool: async () => toolResult({ items: [{ login: 'octocat' }] }),
    });
    assert.strictEqual(await GithubMcpAdapter.validateAuthor(service, { username: 'octocat' }, SESSION), true);
  });

  test('validateAuthor_notFound_returnsFalse', async () => {
    const { service } = makeConnectionService({
      callTool: async () => toolResult({ items: [] }),
    });
    assert.strictEqual(await GithubMcpAdapter.validateAuthor(service, { username: 'ghost' }, SESSION), false);
  });

  test('fetchOpenPullRequests_checkRunsWrappedInObject_doesNotThrow_derivesStatus', async () => {
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        const typedArgs = args as Record<string, unknown>;
        if (name === 'list_pull_requests') {
          return toolResult([
            {
              number: 7,
              title: 'Has failing checks',
              html_url: 'https://github.com/acme/widgets/pull/7',
              user: { login: 'alice' },
              state: 'open',
              draft: false,
              merged_at: null,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-02T00:00:00Z',
            },
          ]);
        }
        if (name === 'pull_request_read') {
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_check_runs') {
            return toolResult({ total_count: 1, check_runs: [{ status: 'completed', conclusion: 'failure' }] });
          }
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION);

    assert.strictEqual(result[0].checkStatus, 'FAILURE');
  });

  test('fetchOpenPullRequests_entryMissingLabelsAndReviewers_doesNotThrow_mapsToEmptyArrays', async () => {
    // The real GitHub MCP server appears to omit `labels`/`requested_reviewers` entirely for a PR
    // that has neither, rather than sending `[]` — caused a live "Cannot read properties of
    // undefined (reading 'map')" crash (see DecisionLog.md).
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        const typedArgs = args as Record<string, unknown>;
        if (name === 'list_pull_requests') {
          return toolResult([
            {
              number: 5,
              title: 'No labels or reviewers',
              html_url: 'https://github.com/acme/widgets/pull/5',
              user: { login: 'alice' },
              state: 'open',
              draft: false,
              merged_at: null,
              created_at: '2026-01-01T00:00:00Z',
              updated_at: '2026-01-02T00:00:00Z',
            },
          ]);
        }
        if (name === 'pull_request_read') {
          if (typedArgs.method === 'get') return toolResult({ mergeable: null });
          return toolResult([]);
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION);

    assert.strictEqual(result.length, 1);
    assert.deepStrictEqual(result[0].labels, []);
    assert.deepStrictEqual(result[0].requestedReviewers, []);
  });

  test('fetchOpenPullRequests_labelMissingName_skipsLookupAndMapsNoLabel', async () => {
    let labelCalls = 0;
    const { service } = makeConnectionService({
      callTool: async (_serverId, name, args) => {
        const typedArgs = args as Record<string, unknown>;
        if (name === 'list_pull_requests') {
          return toolResult([{
            number: 31,
            title: 'Malformed label payload',
            html_url: 'https://github.com/acme/widgets/pull/31',
            user: { login: 'alice' },
            state: 'open',
            draft: false,
            merged_at: null,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-02T00:00:00Z',
            labels: [{}, { name: '' }, null],
          }]);
        }
        if (name === 'pull_request_read') {
          if (typedArgs.method === 'get') return toolResult({ mergeable: true });
          if (typedArgs.method === 'get_check_runs') return toolResult([]);
          return toolResult([]);
        }
        if (name === 'get_label') {
          labelCalls++;
          return toolResult({ color: 'abcdef' });
        }
        throw new Error(`unexpected tool call: ${name}`);
      },
    });

    const result = await GithubMcpAdapter.fetchOpenPullRequests(service, { owner: 'malformed', repo: 'labels' }, SESSION);

    assert.strictEqual(labelCalls, 0);
    assert.deepStrictEqual(result[0].labels, []);
  });

  test('fetchOpenPullRequests_unparsableToolResult_throwsRealMessageNotUnknownError', async () => {
    const { service } = makeConnectionService({
      callTool: async () => ({ unexpected: 'shape, no content array' }),
    });

    await assert.rejects(
      GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION),
      (error: { message?: string }) => {
        assert.strictEqual(error.message, 'Unexpected GitHub MCP tool result: no text content.');
        return true;
      },
    );
  });

  test('fetchOpenPullRequests_toolErrorText_isReportedInsteadOfJsonParseError', async () => {
    const { service } = makeConnectionService({
      callTool: async () => ({ isError: true, content: [{ type: 'text', text: 'missing required ref' }] }),
    });

    await assert.rejects(
      GithubMcpAdapter.fetchOpenPullRequests(service, REPO, SESSION),
      (error: { message?: string }) => {
        assert.strictEqual(error.message, 'missing required ref');
        return true;
      },
    );
  });

  test('getRateLimitStatus_noToolAvailable_returnsPlaceholderAndLogs', async () => {
    const { service } = makeConnectionService({ callTool: async () => toolResult({}) });
    const result = await GithubMcpAdapter.getRateLimitStatus(service, SESSION);
    assert.strictEqual(result.remaining, Infinity);
    assert.strictEqual(result.resetAt, new Date(0).toISOString());
  });

  test('fetchOpenPullRequests_rateLimitWithoutReset_appliesSharedCooldown', async () => {
    let calls = 0;
    const { service } = makeConnectionService({
      callTool: async () => {
        calls++;
        throw { serverId: 'github', category: 'rate-limited', detail: 'too many requests' };
      },
    });

    await assert.rejects(
      GithubMcpAdapter.fetchOpenPullRequests(service, { owner: 'cooldown', repo: 'first' }, SESSION),
      (error: { status?: number; response?: { headers?: Record<string, string> } }) => {
        assert.strictEqual(error.status, 403);
        assert.ok(error.response?.headers?.['x-ratelimit-reset']);
        return true;
      },
    );
    const callsAtLimit = calls;

    await assert.rejects(
      GithubMcpAdapter.fetchOpenPullRequests(service, { owner: 'cooldown', repo: 'second' }, SESSION),
      (error: { status?: number }) => {
        assert.strictEqual(error.status, 403);
        return true;
      },
    );

    assert.strictEqual(calls, callsAtLimit);
  });
});
