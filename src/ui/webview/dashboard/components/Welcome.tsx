import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import type { DashboardState } from '../state';

export interface WelcomeProps {
  state: DashboardState;
  onGithubSignIn: () => void;
  onOpenSetup: () => void;
}

export function Welcome({ state, onGithubSignIn, onOpenSetup }: WelcomeProps) {
  const signingIn = state.host.status?.github?.kind === 'signingIn';
  return (
    <section class="welcome">
      <div class="welcome-icon">
        <Icon name="bell" size="lg" />
      </div>
      <h2>See what needs you — without leaving VS Code</h2>
      <p class="muted">
        DevMate watches your GitHub pull requests and Jira tickets and lists only what needs your attention:
        reviews you owe, failing checks, requested changes, new comments and due dates.
      </p>
      <div class="row wrap center">
        <Button disabled={signingIn} onClick={onGithubSignIn}>
          <Icon name="pr" />
          {signingIn ? 'Signing in…' : 'Sign in to GitHub'}
        </Button>
        <Button variant="secondary" onClick={onOpenSetup}>
          <Icon name="gear" />
          Open Setup
        </Button>
      </div>
      <p class="muted small">Setup takes about a minute. Jira and AI are optional.</p>
    </section>
  );
}