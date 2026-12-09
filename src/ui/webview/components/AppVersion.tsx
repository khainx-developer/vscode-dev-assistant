export interface AppVersionProps {
  version: string;
}

export function AppVersion({ version }: AppVersionProps) {
  if (!version) return null;
  return <div class="app-version" title="DevMate Kit version">v{version}</div>;
}
