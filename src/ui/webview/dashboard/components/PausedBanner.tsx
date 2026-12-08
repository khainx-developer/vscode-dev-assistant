import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { monitoringPaused } from '../selectors';
import type { DashboardState } from '../state';

export interface PausedBannerProps {
  state: DashboardState;
  onResume: () => void;
}

export function PausedBanner({ state, onResume }: PausedBannerProps) {
  if (!monitoringPaused(state)) return null;
  return (
    <Banner
      icon="info"
      action={<Button onClick={onResume}>Resume</Button>}
    >
      <strong>Monitoring paused.</strong> DevMate is not refreshing or connecting to GitHub or Jira. Your sign-in is kept.
    </Banner>
  );
}