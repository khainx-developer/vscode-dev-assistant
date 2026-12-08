import type { ActionTrackStatus } from '../../../services/analysis/actionTracker';
import type { AnalysisView, AiViewState, HostEvent, InboxState, SessionStatus } from '../../../shared/messages';
import type { GitHubViewState } from '../../../shared/githubTypes';
import type { JiraViewState } from '../../../shared/jiraTypes';

export interface DashboardHost {
  github: GitHubViewState | null;
  jira: JiraViewState | null;
  inbox: InboxState | null;
  status: SessionStatus | null;
  ai: AiViewState | null;
}

export interface DashboardUi {
  view: 'attention' | 'myPrs' | 'teamPrs' | 'jira';
  mineOnly: boolean;
  teamFilter: string;
  jiraFilters: Record<string, string>;
  open: Record<string, boolean>;
  nextActionsShowAll: boolean;
  expanded: Record<string, boolean>;
  analysisUnlocked: Record<string, boolean>;
  analysisDetailOpen: Record<string, boolean>;
}

export type CardAnalysisEntry =
  | { status: 'analyzing' }
  | { status: 'unavailable'; reason?: string }
  | {
    status: 'ready' | 'stale';
    analysis: AnalysisView;
    actionStatus?: Record<string, ActionTrackStatus>;
  };

export interface DashboardTransient {
  menuKey: string | null;
  analysisByKey: Record<string, CardAnalysisEntry>;
  flash: { key: string; token: number } | null;
}

export interface DashboardState {
  host: DashboardHost;
  ui: DashboardUi;
  transient: DashboardTransient;
}

export type DashboardUiAction =
  | { kind: 'view'; view: DashboardUi['view'] }
  | { kind: 'toggleGroup'; group: string }
  | { kind: 'nextActionsShowAll'; show: boolean }
  | { kind: 'toggleDetail'; key: string }
  | { kind: 'toggleAnalysisDetail'; key: string }
  | { kind: 'analysisRun'; key: string; force?: boolean }
  | { kind: 'analysisToggleDone'; key: string; actionKey: string; done: boolean }
  | { kind: 'snoozeMenu'; key: string | null }
  | { kind: 'mineOnly'; value: boolean }
  | { kind: 'teamFilter'; value: string }
  | { kind: 'jiraFilter'; queryLabel: string; value: string }
  | { kind: 'flashItem'; key: string };

export type DashboardAction =
  | { type: 'host'; event: HostEvent }
  | { type: 'ui'; action: DashboardUiAction };

export const defaultDashboardUi = (): DashboardUi => ({
  view: 'attention',
  mineOnly: false,
  teamFilter: '',
  jiraFilters: {},
  open: { snoozed: false, nextActions: true },
  nextActionsShowAll: false,
  expanded: {},
  analysisUnlocked: {},
  analysisDetailOpen: {},
});

export const initialDashboardState = (ui: DashboardUi = defaultDashboardUi()): DashboardState => ({
  host: {
    github: null,
    jira: null,
    inbox: null,
    status: null,
    ai: null,
  },
  ui,
  transient: {
    menuKey: null,
    analysisByKey: {},
    flash: null,
  },
});

function validTeammateNames(github: GitHubViewState | null): string[] {
  const names = (github?.monitoredAuthors || [])
    .filter((author) => author.status === 'valid')
    .map((author) => author.username);
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = String(name || '').trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeTeamFilter(ui: DashboardUi, github: GitHubViewState | null): DashboardUi {
  if (!ui.teamFilter) return ui;
  const teammates = validTeammateNames(github);
  if (!teammates.some((name) => name.toLowerCase() === ui.teamFilter.toLowerCase())) {
    return { ...ui, teamFilter: '' };
  }
  return ui;
}

function mergeAnalysisSnapshot(
  current: Record<string, CardAnalysisEntry>,
  incoming: Record<string, { status: 'ready' | 'stale'; analysis: AnalysisView; actionStatus: Record<string, ActionTrackStatus> }>,
): Record<string, CardAnalysisEntry> {
  const next = { ...current };
  for (const key of Object.keys(next)) {
    const status = next[key]?.status;
    if ((status === 'ready' || status === 'stale') && !incoming[key]) {
      delete next[key];
    }
  }
  for (const [key, entry] of Object.entries(incoming)) {
    if (next[key]?.status === 'analyzing') continue;
    next[key] = entry;
  }
  return next;
}

function handleHostEvent(state: DashboardState, event: HostEvent): DashboardState {
  switch (event.command) {
    case 'github.state': {
      const ui = normalizeTeamFilter(state.ui, event.state);
      return {
        ...state,
        host: { ...state.host, github: event.state },
        ui: ui === state.ui ? state.ui : ui,
      };
    }
    case 'jira.state':
      return { ...state, host: { ...state.host, jira: event.state } };
    case 'dashboard.inboxState':
      return { ...state, host: { ...state.host, inbox: event.state } };
    case 'session.status':
      return { ...state, host: { ...state.host, status: event.status } };
    case 'ai.state':
      return { ...state, host: { ...state.host, ai: event.state } };
    case 'analysis.analyzing':
      if (!event.key) return state;
      return {
        ...state,
        transient: {
          ...state.transient,
          analysisByKey: { ...state.transient.analysisByKey, [event.key]: { status: 'analyzing' } },
        },
      };
    case 'analysis.result':
      if (!event.key || !event.analysis) return state;
      return {
        ...state,
        transient: {
          ...state.transient,
          analysisByKey: {
            ...state.transient.analysisByKey,
            [event.key]: { status: 'ready', analysis: event.analysis },
          },
        },
      };
    case 'analysis.unavailable':
      if (!event.key) return state;
      return {
        ...state,
        transient: {
          ...state.transient,
          analysisByKey: {
            ...state.transient.analysisByKey,
            [event.key]: { status: 'unavailable', reason: event.reason },
          },
        },
      };
    case 'analysis.snapshot':
      return {
        ...state,
        transient: {
          ...state.transient,
          analysisByKey: mergeAnalysisSnapshot(state.transient.analysisByKey, event.entries || {}),
        },
      };
    default:
      return state;
  }
}

function handleUiAction(state: DashboardState, action: DashboardUiAction): DashboardState {
  switch (action.kind) {
    case 'view':
      return { ...state, ui: { ...state.ui, view: action.view } };
    case 'toggleGroup': {
      const open = { ...state.ui.open, [action.group]: !state.ui.open[action.group] };
      return { ...state, ui: { ...state.ui, open } };
    }
    case 'nextActionsShowAll':
      return { ...state, ui: { ...state.ui, nextActionsShowAll: action.show } };
    case 'toggleDetail': {
      const expanded = { ...state.ui.expanded };
      expanded[action.key] = !expanded[action.key];
      if (!expanded[action.key]) delete expanded[action.key];
      return { ...state, ui: { ...state.ui, expanded } };
    }
    case 'toggleAnalysisDetail': {
      if (!state.ui.analysisUnlocked[action.key]) return state;
      const analysisDetailOpen = { ...state.ui.analysisDetailOpen };
      if (analysisDetailOpen[action.key]) delete analysisDetailOpen[action.key];
      else analysisDetailOpen[action.key] = true;
      return { ...state, ui: { ...state.ui, analysisDetailOpen } };
    }
    case 'analysisRun': {
      const analysisUnlocked = { ...state.ui.analysisUnlocked, [action.key]: true };
      const analysisDetailOpen = { ...state.ui.analysisDetailOpen, [action.key]: true };
      const previous = state.transient.analysisByKey[action.key] || {};
      return {
        ...state,
        ui: { ...state.ui, analysisUnlocked, analysisDetailOpen },
        transient: {
          ...state.transient,
          analysisByKey: { ...state.transient.analysisByKey, [action.key]: { ...previous, status: 'analyzing' } },
        },
      };
    }
    case 'analysisToggleDone': {
      const entry = state.transient.analysisByKey[action.key];
      if (!entry || (entry.status !== 'ready' && entry.status !== 'stale')) return state;
      const nextStatus: ActionTrackStatus = action.done ? 'done' : 'open';
      return {
        ...state,
        transient: {
          ...state.transient,
          analysisByKey: {
            ...state.transient.analysisByKey,
            [action.key]: {
              ...entry,
              actionStatus: { ...(entry.actionStatus || {}), [action.actionKey]: nextStatus },
            },
          },
        },
      };
    }
    case 'snoozeMenu':
      return { ...state, transient: { ...state.transient, menuKey: action.key } };
    case 'mineOnly':
      return { ...state, ui: { ...state.ui, mineOnly: action.value } };
    case 'teamFilter':
      return { ...state, ui: { ...state.ui, teamFilter: action.value } };
    case 'jiraFilter': {
      const jiraFilters = { ...state.ui.jiraFilters, [action.queryLabel]: action.value };
      return { ...state, ui: { ...state.ui, jiraFilters } };
    }
    case 'flashItem': {
      const token = (state.transient.flash?.key === action.key ? state.transient.flash.token : 0) + 1;
      return { ...state, transient: { ...state.transient, flash: { key: action.key, token } } };
    }
    default:
      return state;
  }
}

export function dashboardReducer(state: DashboardState, action: DashboardAction): DashboardState {
  if (action.type === 'host') {
    return handleHostEvent(state, action.event);
  }
  return handleUiAction(state, action.action);
}

export const eventHandling = {
  'github.state': 'handled',
  'github.addResult': 'ignored',
  'github.operationResult': 'ignored',
  'jira.state': 'handled',
  'jira.connectionResult': 'ignored',
  'jira.currentUserResult': 'ignored',
  'jira.teamMemberResult': 'ignored',
  'jira.queryResult': 'ignored',
  'jira.updateQueryResult': 'ignored',
  'jira.operationResult': 'ignored',
  'dashboard.inboxState': 'handled',
  'session.status': 'handled',
  'ai.state': 'handled',
  'analysis.analyzing': 'handled',
  'analysis.result': 'handled',
  'analysis.unavailable': 'handled',
  'analysis.snapshot': 'handled',
  'nav.showTab': 'ignored',
} as const satisfies Record<HostEvent['command'], 'handled' | 'ignored'>;