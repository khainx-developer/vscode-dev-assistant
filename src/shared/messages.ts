import type { ActionTrackStatus } from '../services/analysis/actionTracker';
import type { ActionKind, AnalysisConfidence, Finding } from '../services/analysis/types';
import type { AttentionInboxItem } from '../services/attention/attentionInboxBuilder';
import type { SnoozeOption } from '../services/attention/snooze';
import type { AiEnableProvider, AiProvider, ChatModelInfo } from '../services/ai/aiSettings';
import type {
  DashboardStatus,
  GitHubConnectionState,
  JiraConnectionState,
} from '../services/session/connectionState';
import type { SetupStatus, SetupStepId } from '../services/session/setupStatus';
import type { GitHubIncomingMessage, GitHubOutgoingMessage } from './githubTypes';
import type { JiraIncomingMessage, JiraOutgoingMessage } from './jiraTypes';

export interface AnalysisActionView {
  kind: ActionKind;
  actionKey: string;
  title: string;
  detail?: string;
  findings?: Finding[];
  draft?: string;
  checklist?: string[];
  link?: string;
  openLabel?: string;
  handoffPrompt?: string;
}

export interface AnalysisView {
  itemKey: string;
  stateHash: string;
  situation: string;
  confidence: AnalysisConfidence;
  actions: AnalysisActionView[];
  analyzedAt: string;
}


export type SidebarTab = 'home' | 'tools' | 'setup';


export type SessionCommand =
  | GitHubIncomingMessage
  | JiraIncomingMessage
  | { command: 'session.ready' }
  | { command: 'session.refreshAll' }
  | { command: 'attention.snooze'; key: string; option: SnoozeOption }
  | { command: 'attention.unsnooze'; key: string }
  | { command: 'analysis.run'; key: string; force?: boolean }
  | { command: 'analysis.markDone'; key: string; actionKey: string }
  | { command: 'analysis.unmarkDone'; key: string; actionKey: string }
  | { command: 'analysis.copyText'; text: string }
  | { command: 'analysis.openLink'; url: string }
  | { command: 'ai.reviewInChat'; key: string; template?: string }
  | { command: 'ai.standup' }
  | { command: 'ai.cancel' }
  | { command: 'ai.setProvider'; provider: AiProvider }
  | { command: 'ai.setModel'; modelId: string }
  | { command: 'ai.setAnalysisAuto'; enabled: boolean }
  | { command: 'ai.loadModels' }
  | { command: 'ai.cliTerminal'; action: 'install' | 'login' }
  | { command: 'settings.setNotifications'; enabled: boolean }
  | { command: 'settings.setMonitoring'; enabled: boolean }
  | {
      command: 'settings.setWorkingHours';
      enabled?: boolean;
      days?: Array<'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'>;
      start?: string;
      end?: string;
    };

export type SurfaceCommand =
  | { command: 'nav.openDashboard' }
  | { command: 'nav.openSetup'; step?: SetupStepId }
  | { command: 'nav.openTool'; toolId: string }
  | { command: 'nav.openSettings' };

export type WebviewCommand = SessionCommand | SurfaceCommand;


export interface SnoozedItemView {
  item: AttentionInboxItem;
  snoozeKey: string;
  until: number;
}

export interface DashboardCounts {
  attention: number;
  myPrs: number;
  teamPrs: number;
  myJira: number;
  snoozed: number;
}

export interface InboxState {
  items: AttentionInboxItem[] | null;
  snoozed: SnoozedItemView[];
  counts: DashboardCounts;
}

export interface SessionStatus {
  github: GitHubConnectionState;
  jira: JiraConnectionState;
  dashboard: DashboardStatus;
  setup: SetupStatus;
  lastRefreshAt: string | null;
  isRefreshing: boolean;
  notificationsEnabled: boolean;
  monitoringEnabled: boolean;
  monitoringManuallyEnabled: boolean;
  workingHours: {
    enabled: boolean;
    days: Array<'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'>;
    start: string;
    end: string;
  };
}

export type AiRunKind = 'standup';

export interface AiRunState {
  id: number;
  kind: AiRunKind;
  title: string;
  status: 'running' | 'done' | 'error' | 'cancelled';
  text: string;
  error?: string;
  setupHint?: boolean;
  modelName?: string;
}

export interface AiChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface AiCardThread {
  key: string;
  messages: AiChatMessage[];
  status: 'idle' | 'running' | 'error';
  error?: string;
  setupHint?: boolean;
  modelName?: string;
}

export interface AiViewState {
  provider: AiProvider;
  supported: boolean;
  selectedModelId: string | null;
  models: ChatModelInfo[] | null;
  modelsLoading: boolean;
  run: AiRunState | null;
  threads: Record<string, AiCardThread>;
  cliAvailable: boolean;
  cliAuthenticated: boolean;
  suggestCursorCli: boolean;
  defaultEnableProvider: AiEnableProvider;
  cursorHost: boolean;
  analysisAuto: boolean;
}

export type AnalysisSnapshotEntry =
  | {
    status: 'ready';
    analysis: AnalysisView;
    actionStatus: Record<string, ActionTrackStatus>;
  }
  | {
    status: 'stale';
    analysis: AnalysisView;
    actionStatus: Record<string, ActionTrackStatus>;
  };

export type SessionEvent =
  | GitHubOutgoingMessage
  | JiraOutgoingMessage
  | { command: 'dashboard.inboxState'; state: InboxState }
  | { command: 'session.status'; status: SessionStatus }
  | { command: 'ai.state'; state: AiViewState }
  | { command: 'analysis.analyzing'; key: string }
  | { command: 'analysis.result'; key: string; analysis: AnalysisView }
  | { command: 'analysis.unavailable'; key: string; reason?: string }
  | { command: 'analysis.snapshot'; entries: Record<string, AnalysisSnapshotEntry> };

export type SurfaceEvent =
  | { command: 'nav.showTab'; tab: SidebarTab; step?: SetupStepId };

export type HostEvent = SessionEvent | SurfaceEvent;
