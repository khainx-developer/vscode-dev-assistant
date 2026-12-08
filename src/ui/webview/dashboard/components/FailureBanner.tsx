import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { monitoringPaused } from '../selectors';
import type { DashboardState } from '../state';

export interface FailureBannerProps {
  state: DashboardState;
  onRetry: () => void;
}

export function FailureBanner({ state, onRetry }: FailureBannerProps) {
  const status = state.host.status;
  if (monitoringPaused(state) || status?.dashboard?.kind !== 'partialFailure') return null;
  const messages = status.dashboard.messages || [];
  return (
    <Banner
      icon="alert"
      action={<Button variant="secondary" onClick={onRetry}>Retry</Button>}
    >
      <strong>Some data could not be refreshed.</strong> Everything else below is up to date.
      <ul>
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </Banner>
  );
}