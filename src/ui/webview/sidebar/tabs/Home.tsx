import { useBridge } from '../../runtime/BridgeContext';
import { Icon } from '../../components/Icon';
import { SkeletonList } from '../../components/Skeleton';
import { CompactItem } from '../../items/CompactItem';
import { clockTime } from '../../shared/time';
import {
  aiOn,
  githubPillKind,
  githubSignedIn,
  jiraConnected,
  jiraPillKind,
} from '../selectors';
import type { SidebarState } from '../state';
import type { SidebarUiAction } from '../state';

const HOME_LIMIT = 5;

export interface HomeTabProps {
  state: SidebarState;
  now: number;
  dispatchUi: (action: SidebarUiAction) => void;
}

function StatusPill({
  kind,
  label,
  onOpen,
}: {
  kind: 'ok' | 'warn' | 'off';
  label: string;
  step: string;
  onOpen: () => void;
}) {
  const cls = kind === 'ok' ? 'ok' : kind === 'warn' ? 'warn' : 'off';
  const stateText = kind === 'ok' ? 'connected' : kind === 'warn' ? 'needs attention' : 'not connected';
  return (
    <button type="button" class={`status-pill ${cls}`} title={`${label}: ${stateText} — open Setup`} onClick={onOpen}>
      <span class="state-dot" />
      {label}
      <span class="sr-only">
        {' '}
        {stateText}
      </span>
    </button>
  );
}

export function HomeTab({ state, now, dispatchUi }: HomeTabProps) {
  const bridge = useBridge();
  const status = state.host.status;
  const inbox = state.host.inbox;

  if (!status) {
    return <SkeletonList />;
  }

  if (status.dashboard.kind === 'needsSetup') {
    const signingIn = status.github?.kind === 'signingIn';
    return (
      <section class="welcome">
        <div class="welcome-mark">
          <Icon name="bell" size="lg" />
        </div>
        <h2>Your daily work radar</h2>
        <p>
          See the pull requests and Jira tickets that need
          {' '}
          <em>you</em>
          {' '}
          — reviews you owe, failing checks, new comments, due dates — without leaving VS Code.
        </p>
        <button type="button" class="block" disabled={signingIn} onClick={() => bridge.post({ command: 'github.signIn' })}>
          <Icon name="pr" size="sm" />
          {signingIn ? 'Signing in…' : 'Sign in to GitHub'}
        </button>
        <button type="button" class="secondary block" onClick={() => dispatchUi({ kind: 'tab', tab: 'setup' })}>
          <Icon name="gear" size="sm" />
          Start setup
        </button>
        <p class="muted small">
          Jira and AI are optional. Text tools work right away in the
          {' '}
          <button type="button" class="link" onClick={() => dispatchUi({ kind: 'tab', tab: 'tools' })}>
            Tools
          </button>
          {' '}
          tab.
        </p>
      </section>
    );
  }

  const counts = inbox?.counts || { attention: 0, myPrs: 0, teamPrs: 0, myJira: 0 };
  const items = inbox?.items;
  const refreshing = !!status.isRefreshing;
  const signedIn = githubSignedIn(state);
  const jiraOk = jiraConnected(state);
  const paused = status.monitoringEnabled === false;

  return (
    <div class="home">
      <div class="pills">
        <StatusPill
          kind={githubPillKind(state)}
          label="GitHub"
          step="monitoring"
          onOpen={() => dispatchUi({ kind: 'openStep', step: signedIn ? 'monitoring' : 'github' })}
        />
        <StatusPill kind={jiraPillKind(state)} label="Jira" step="jira" onOpen={() => dispatchUi({ kind: 'openStep', step: 'jira' })} />
        <StatusPill kind={aiOn(state) ? 'ok' : 'off'} label="AI" step="ai" onOpen={() => dispatchUi({ kind: 'openStep', step: 'ai' })} />
        <span class="spacer" />
        <button
          type="button"
          class="ghost icon-only"
          disabled={refreshing || paused}
          title={paused ? 'Monitoring is paused' : 'Refresh now'}
          aria-label="Refresh now"
          onClick={() => bridge.post({ command: 'session.refreshAll' })}
        >
          <span class={refreshing ? 'spin' : ''}>
            <Icon name="refresh" size="sm" />
          </span>
        </button>
      </div>
      {paused ? (
        <div class="banner small" role="status">
          <Icon name="info" size="sm" />
          <div class="banner-body">
            <strong>Monitoring paused.</strong>
            {' '}
            GitHub and Jira stay disconnected until you resume.
          </div>
          <button type="button" class="secondary" onClick={() => bridge.post({ command: 'settings.setMonitoring', enabled: true })}>
            Resume
          </button>
        </div>
      ) : status.dashboard.kind === 'partialFailure' ? (
        <div class="banner small" role="status">
          <Icon name="alert" size="sm" />
          <div class="banner-body">
            {status.dashboard.messages.map((message) => (
              <span key={message}>
                {message}
                <br />
              </span>
            ))}
          </div>
        </div>
      ) : null}
      <HomeNudges state={state} dispatchUi={dispatchUi} />
      <button
        type="button"
        class="stats"
        title="Open the Daily Tasks dashboard"
        onClick={() => bridge.post({ command: 'nav.openDashboard' })}
      >
        <span class={`stat${counts.attention > 0 ? ' danger' : ''}`}>
          <span class="stat-value">{items ? counts.attention : '…'}</span>
          <span class="stat-label">Need attention</span>
        </span>
        <span class="stat">
          <span class="stat-value">{signedIn ? counts.myPrs : '—'}</span>
          <span class="stat-label">My PRs</span>
        </span>
        <span class="stat">
          <span class="stat-value">{signedIn ? counts.teamPrs : '—'}</span>
          <span class="stat-label">Team PRs</span>
        </span>
        <span class="stat">
          <span class="stat-value">{jiraOk ? counts.myJira : '—'}</span>
          <span class="stat-label">My Jira</span>
        </span>
      </button>
      <div class="home-section-head">
        <h2>Needs your attention</h2>
        {items && inbox?.snoozed?.length ? (
          <span class="muted small">
            {inbox.snoozed.length}
            {' '}
            snoozed
          </span>
        ) : null}
      </div>
      {!items ? (
        <SkeletonList />
      ) : items.length === 0 ? (
        <div class="empty compact">
          <span class="empty-icon">
            <Icon name="checkCircle" size="lg" />
          </span>
          <p class="empty-title">You’re clear — nothing needs your attention right now.</p>
          {status.lastRefreshAt ? (
            <p class="small">
              Last checked at
              {' '}
              {clockTime(status.lastRefreshAt)}
              .
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <div class="compact-list">
            {items.slice(0, HOME_LIMIT).map((item) => (
              <CompactItem
                key={item.key}
                item={item}
                now={now}
                onOpenPr={(repoKey, number, url) => bridge.post({ command: 'github.openPr', repoKey, number, url })}
                onOpenJira={(url) => bridge.post({ command: 'jira.openTask', url })}
              />
            ))}
          </div>
          {items.length > HOME_LIMIT ? (
            <button type="button" class="link see-all" onClick={() => bridge.post({ command: 'nav.openDashboard' })}>
              See all
              {' '}
              {items.length}
              {' '}
              items
            </button>
          ) : null}
        </>
      )}
      <div class="home-actions">
        <button type="button" class="block" onClick={() => bridge.post({ command: 'nav.openDashboard' })}>
          <Icon name="dashboard" size="sm" />
          Open Daily Tasks
        </button>
      </div>
      <p class="muted small footnote">
        {paused ? 'Monitoring paused' : refreshing ? 'Refreshing…' : status.lastRefreshAt ? `Updated ${clockTime(status.lastRefreshAt)} · refreshes every 10 min` : ''}
      </p>
    </div>
  );
}

function HomeNudges({ state, dispatchUi }: { state: SidebarState; dispatchUi: (action: SidebarUiAction) => void }) {
  const bridge = useBridge();
  const status = state.host.status;
  const github = state.host.github;
  const nudges: { icon: string; text: string; label: string; action: () => void }[] = [];

  if (status?.github?.kind === 'signedOut' || status?.github?.kind === 'error') {
    nudges.push({
      icon: 'pr',
      text: 'Sign in to see pull requests that need your review.',
      label: 'Sign in',
      action: () => bridge.post({ command: 'github.signIn' }),
    });
  } else if (githubSignedIn(state) && github && github.monitoredRepos.length === 0) {
    nudges.push({
      icon: 'repo',
      text: 'Add repositories or teammates so DevMate can watch the right PRs.',
      label: 'Open Setup',
      action: () => dispatchUi({ kind: 'openStep', step: 'monitoring' }),
    });
  }
  if (status?.jira?.kind === 'disconnected') {
    nudges.push({
      icon: 'ticket',
      text: 'Connect Jira to include tickets and due dates in your inbox.',
      label: 'Connect Jira',
      action: () => dispatchUi({ kind: 'openStep', step: 'jira' }),
    });
  }

  return (
    <>
      {nudges.map((nudge) => (
        <div key={nudge.text} class="nudge">
          <Icon name={nudge.icon} size="sm" />
          <span>{nudge.text}</span>
          <button type="button" class="link" onClick={nudge.action}>
            {nudge.label}
          </button>
        </div>
      ))}
    </>
  );
}