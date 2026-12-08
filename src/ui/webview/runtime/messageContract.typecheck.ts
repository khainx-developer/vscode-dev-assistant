import type { WebviewCommand } from '../../../shared/messages';

const sessionCommands = [
  { command: 'session.ready' },
  { command: 'session.refreshAll' },
] as const satisfies readonly WebviewCommand[];

const githubCommands = [
  { command: 'github.signIn' },
  { command: 'github.refresh' },
] as const satisfies readonly WebviewCommand[];

const jiraCommands = [
  { command: 'jira.refresh' },
  { command: 'jira.disconnect' },
] as const satisfies readonly WebviewCommand[];

const aiCommands = [
  { command: 'ai.standup' },
  { command: 'ai.loadModels' },
] as const satisfies readonly WebviewCommand[];

const analysisCommands = [
  { command: 'analysis.run', key: 'item-key' },
  { command: 'analysis.copyText', text: '' },
] as const satisfies readonly WebviewCommand[];

const settingsCommands = [
  { command: 'settings.setMonitoring', enabled: true },
  { command: 'settings.setNotifications', enabled: false },
] as const satisfies readonly WebviewCommand[];

const navCommands = [
  { command: 'nav.openDashboard' },
  { command: 'nav.openTool', toolId: 'base64' },
] as const satisfies readonly WebviewCommand[];

void sessionCommands;
void githubCommands;
void jiraCommands;
void aiCommands;
void analysisCommands;
void settingsCommands;
void navCommands;