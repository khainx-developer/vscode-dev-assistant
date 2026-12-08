import { useBridge } from '../../runtime/BridgeContext';
import { githubSignedIn } from '../selectors';
import type { SidebarState } from '../state';
import { isPending, operationFeedback } from '../helpers';

export interface GithubStepProps {
  state: SidebarState;
}

export function GithubStep({ state }: GithubStepProps) {
  const bridge = useBridge();
  const status = state.host.status;
  const github = state.host.github;
  const signingIn = status?.github?.kind === 'signingIn';
  const githubKind = status?.github?.kind;
  const reconnecting = isPending(github, 'github.reconnect');
  const signedIn = githubSignedIn(state);
  const showReconnect = signedIn || githubKind === 'error' || githubKind === 'degraded' || reconnecting;

  if (showReconnect) {
    return (
      <>
        {github?.me ? (
          <p>
            Signed in as
            {' '}
            <strong>{github.me}</strong>
            .
          </p>
        ) : (
          <p class="field-help">
            {(status?.github && 'message' in status.github && status.github.message) || 'GitHub sign-in needs attention.'}
          </p>
        )}
        <p class="field-help">
          DevMate uses the GitHub account you’re signed into in VS Code. Switch accounts from the Accounts menu, or reconnect to renew access.
        </p>
        <button type="button" disabled={reconnecting || signingIn} onClick={() => bridge.post({ command: 'github.reconnect' })}>
          {reconnecting || signingIn ? 'Waiting for browser…' : 'Reconnect'}
        </button>
        {operationFeedback(github, 'github.reconnect', 'Reconnected.')}
      </>
    );
  }

  return (
    <>
      <p class="field-help">DevMate uses your GitHub account in VS Code and only reads pull requests in repositories you choose.</p>
      <button type="button" disabled={signingIn} onClick={() => bridge.post({ command: 'github.signIn' })}>
        {signingIn ? 'Waiting for browser…' : 'Sign in to GitHub'}
      </button>
      {operationFeedback(github, 'github.signIn', 'Signed in.')}
    </>
  );
}