import type { DashboardState } from './state';

export interface SectionBodyComponentProps {
  state: DashboardState;
  now: number;
  onGithubSignIn: () => void;
  onOpenSetup: (step?: string) => void;
  onToggleDetail: (key: string) => void;
  onOpenPr: (repoKey: string, number: number, url: string) => void;
  onOpenJira: (url: string) => void;
  onTeamFilter: (value: string) => void;
  onJiraFilter: (queryLabel: string, value: string) => void;
}