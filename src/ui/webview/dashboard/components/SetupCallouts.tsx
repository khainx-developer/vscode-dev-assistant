import { Callout } from '../../components/Callout';
import { githubSignedIn, jiraConnected } from '../selectors';
import type { DashboardState } from '../state';
import type { SetupStepId } from '../../../../services/session/setupStatus';

export interface SetupCalloutsProps {
  state: DashboardState;
  onGithubSignIn: () => void;
  onOpenSetup: (step?: SetupStepId) => void;
}

export function SetupCallouts({ state, onGithubSignIn, onOpenSetup }: SetupCalloutsProps) {
  const status = state.host.status;
  if (!status) return null;
  const callouts = [];
  const gh = status.github.kind;
  if (gh === 'signedOut' || gh === 'signingIn' || gh === 'error') {
    callouts.push(
      <Callout
        key="github"
        icon="pr"
        text="Sign in to see pull requests that need your review."
        actionLabel={gh === 'signingIn' ? 'Signing in…' : 'Sign in to GitHub'}
        actionDisabled={gh === 'signingIn'}
        onAction={onGithubSignIn}
      />,
    );
  } else if (githubSignedIn(state) && state.host.github && state.host.github.monitoredRepos.length === 0) {
    callouts.push(
      <Callout
        key="repos"
        icon="repo"
        text="Add repositories or teammates so DevMate can watch the right PRs."
        actionLabel="Open Setup"
        onAction={() => onOpenSetup('monitoring')}
      />,
    );
  }
  if (status.jira.kind === 'disconnected' || status.jira.kind === 'connecting') {
    callouts.push(
      <Callout
        key="jira-connect"
        icon="ticket"
        text="Connect Jira to include tickets and due dates in your inbox."
        actionLabel="Connect Jira"
        onAction={() => onOpenSetup('jira')}
      />,
    );
  } else if (jiraConnected(state) && state.host.jira && (state.host.jira.savedQueries || []).length === 0) {
    callouts.push(
      <Callout
        key="jira-query"
        icon="ticket"
        text="Add a JQL query so DevMate knows which Jira tickets to watch."
        actionLabel="Open Setup"
        onAction={() => onOpenSetup('jira')}
      />,
    );
  }
  if (!callouts.length) return null;
  return <div class="callouts">{callouts}</div>;
}