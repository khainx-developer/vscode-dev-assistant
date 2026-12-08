import type { GitHubViewState } from '../../../shared/githubTypes';
import type { JiraViewState } from '../../../shared/jiraTypes';
import { Icon } from '../components/Icon';
import { FieldError } from '../components/FieldError';

type PendingHost = GitHubViewState | JiraViewState | null;

export function isPending(host: PendingHost, operationId: string): boolean {
  if (!host?.pendingOperations) return false;
  const op = host.pendingOperations[operationId as keyof typeof host.pendingOperations] as { pending?: boolean } | undefined;
  return !!op?.pending;
}

export function operationFeedback(host: PendingHost, operationId: string, okText: string) {
  if (!host?.pendingOperations) return null;
  const op = host.pendingOperations[operationId as keyof typeof host.pendingOperations] as
    | { pending?: boolean; result?: { ok: boolean; reason?: string } }
    | undefined;
  if (!op || op.pending || !op.result) return null;
  if (op.result.ok) {
    return (
      <p class="field-ok" role="status">
        <Icon name="check" size="sm" />
        {' '}
        {okText}
      </p>
    );
  }
  return <FieldError message={op.result.reason || 'That didn’t work. Try again.'} />;
}

export function submitOnEnter(action: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    event.preventDefault();
    action();
  };
}