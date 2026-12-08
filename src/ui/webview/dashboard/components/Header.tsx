import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { clockTime } from '../../shared/time';
import type { SessionStatus } from '../../../../shared/messages';
import { githubSignedIn, jiraConnected, monitoringPaused } from '../selectors';
import type { DashboardState } from '../state';

export interface HeaderProps {
  state: DashboardState;
  showAi?: boolean;
  onRefresh: () => void;
  onStandup: () => void;
}

export function Header({ state, showAi = true, onRefresh, onStandup }: HeaderProps) {
  const status = state.host.status as SessionStatus | null;
  const refreshing = !!status?.isRefreshing;
  const paused = monitoringPaused(state);
  const subtitle = paused
    ? 'Monitoring paused — GitHub and Jira are not connecting.'
    : [
      githubSignedIn(state) && state.host.github?.me ? `GitHub: ${state.host.github.me}` : null,
      jiraConnected(state) && state.host.jira?.currentUser ? `Jira: ${state.host.jira.currentUser}` : null,
    ].filter(Boolean).join(' · ');
  const last = status?.lastRefreshAt ? `Updated ${clockTime(status.lastRefreshAt)}` : '';
  const actionsEnabled = !paused && !refreshing;

  return (
    <header class="page-header">
      <div class="title-block">
        <h1>Daily Tasks</h1>
        <p class="muted">{subtitle || 'Pull requests and Jira tickets that need your attention.'}</p>
      </div>
      <div class="header-actions">
        <span class="muted small" title={paused ? 'Monitoring is paused' : 'Refreshes automatically every 10 minutes'}>
          {paused ? 'Paused' : refreshing ? 'Refreshing…' : last}
        </span>
        <Button
          variant="secondary"
          iconOnly
          disabled={!actionsEnabled}
          title={paused ? 'Monitoring is paused' : 'Refresh now'}
          aria-label="Refresh now"
          onClick={onRefresh}
        >
          <span class={refreshing ? 'spin' : ''}>
            <Icon name="refresh" />
          </span>
        </Button>
        {showAi && !paused ? (
          <Button variant="secondary" title="Generate a Yesterday / Today / Blockers summary" onClick={onStandup}>
            <Icon name="list" />
            Standup
          </Button>
        ) : null}
      </div>
    </header>
  );
}