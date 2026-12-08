import type { SetupStepId } from '../../../services/session/setupStatus';
import type { GitHubViewState } from '../../../shared/githubTypes';
import type { JiraViewState } from '../../../shared/jiraTypes';
import type { AiViewState, HostEvent, InboxState, SessionStatus } from '../../../shared/messages';

export type SidebarTab = 'home' | 'tools' | 'setup';

export interface SidebarUi {
  tab: SidebarTab;
  openStep: SetupStepId | '' | null;
  toolQuery: string;
  toolCollapsed: Record<string, boolean>;
}

export interface SidebarFieldErrors {
  repo: string;
  author: string;
  jiraSite: string;
  jiraUser: string;
  jiraTeam: string;
  jql: string;
}

export interface SidebarTransient {
  errors: SidebarFieldErrors;
  editingQuery: string | null;
  formReset: Record<string, number>;
}

export interface SidebarHost {
  github: GitHubViewState | null;
  jira: JiraViewState | null;
  inbox: InboxState | null;
  status: SessionStatus | null;
  ai: AiViewState | null;
}

export interface SidebarState {
  host: SidebarHost;
  ui: SidebarUi;
  transient: SidebarTransient;
}

export type SidebarUiAction =
  | { kind: 'tab'; tab: SidebarTab }
  | { kind: 'openStep'; step: SetupStepId }
  | { kind: 'toggleStep'; step: SetupStepId; defaultStep: SetupStepId | null }
  | { kind: 'toolQuery'; value: string }
  | { kind: 'toggleToolGroup'; groupId: string }
  | { kind: 'editQuery'; label: string }
  | { kind: 'cancelEdit' }
  | { kind: 'clearError'; field: keyof SidebarFieldErrors };

export type SidebarAction =
  | { type: 'host'; event: HostEvent }
  | { type: 'ui'; action: SidebarUiAction };

function emptyErrors(): SidebarFieldErrors {
  return { repo: '', author: '', jiraSite: '', jiraUser: '', jiraTeam: '', jql: '' };
}

export function defaultSidebarUi(boot?: { initialTab?: SidebarTab; initialStep?: SetupStepId | null }): SidebarUi {
  const ui: SidebarUi = {
    tab: boot?.initialTab || 'home',
    openStep: boot?.initialStep ?? null,
    toolQuery: '',
    toolCollapsed: {},
  };
  if (boot?.initialTab && boot.initialTab !== 'home') {
    ui.tab = boot.initialTab;
  }
  return ui;
}

export const initialSidebarState = (ui: SidebarUi = defaultSidebarUi()): SidebarState => ({
  host: {
    github: null,
    jira: null,
    inbox: null,
    status: null,
    ai: null,
  },
  ui,
  transient: {
    errors: emptyErrors(),
    editingQuery: null,
    formReset: {},
  },
});

function bumpReset(transient: SidebarTransient, ...keys: string[]): SidebarTransient {
  const formReset = { ...transient.formReset };
  for (const key of keys) {
    formReset[key] = (formReset[key] ?? 0) + 1;
  }
  return { ...transient, formReset };
}

function handleHostEvent(state: SidebarState, event: HostEvent): SidebarState {
  switch (event.command) {
    case 'github.state':
      return { ...state, host: { ...state.host, github: event.state } };
    case 'jira.state':
      return { ...state, host: { ...state.host, jira: event.state } };
    case 'dashboard.inboxState':
      return { ...state, host: { ...state.host, inbox: event.state } };
    case 'session.status':
      return { ...state, host: { ...state.host, status: event.status } };
    case 'ai.state':
      return { ...state, host: { ...state.host, ai: event.state } };
    case 'nav.showTab': {
      const ui: SidebarUi = {
        ...state.ui,
        tab: event.tab,
        openStep: event.tab === 'setup' ? (event.step ?? null) : state.ui.openStep,
      };
      return { ...state, ui };
    }
    case 'github.addResult': {
      const errors = { ...state.transient.errors };
      if (event.kind === 'repo') {
        errors.repo = event.ok ? '' : event.reason || 'Could not add that repository.';
      } else {
        errors.author = event.ok ? '' : event.reason || 'Could not add that user.';
      }
      let transient = { ...state.transient, errors };
      if (event.ok) {
        transient = bumpReset(transient, event.kind === 'repo' ? 'ghRepo' : 'ghAuthor');
      }
      return { ...state, transient };
    }
    case 'jira.connectionResult': {
      const errors = {
        ...state.transient.errors,
        jiraSite: event.ok ? '' : event.reason || 'Could not connect to Jira.',
      };
      let transient = { ...state.transient, errors };
      if (event.ok) transient = bumpReset(transient, 'jiraSite');
      return { ...state, transient };
    }
    case 'jira.currentUserResult': {
      const errors = {
        ...state.transient.errors,
        jiraUser: event.ok ? '' : event.reason || 'Could not save your Jira name.',
      };
      let transient = { ...state.transient, errors };
      if (event.ok) transient = bumpReset(transient, 'jiraUser');
      return { ...state, transient };
    }
    case 'jira.teamMemberResult': {
      const errors = {
        ...state.transient.errors,
        jiraTeam: event.ok ? '' : event.reason || 'Could not update Jira teammates.',
      };
      let transient = { ...state.transient, errors };
      if (event.ok) transient = bumpReset(transient, 'jiraTeam');
      return { ...state, transient };
    }
    case 'jira.queryResult':
    case 'jira.updateQueryResult': {
      const errors = {
        ...state.transient.errors,
        jql: event.ok ? '' : event.reason || 'Could not save the query.',
      };
      let transient: SidebarTransient = {
        ...state.transient,
        errors,
        editingQuery: event.ok ? null : state.transient.editingQuery,
      };
      if (event.ok) transient = bumpReset(transient, 'jqlLabel', 'jqlText');
      return { ...state, transient };
    }
    default:
      return state;
  }
}

function handleUiAction(state: SidebarState, action: SidebarUiAction): SidebarState {
  switch (action.kind) {
    case 'tab':
      return { ...state, ui: { ...state.ui, tab: action.tab } };
    case 'openStep':
      return { ...state, ui: { ...state.ui, tab: 'setup', openStep: action.step } };
    case 'toggleStep': {
      const current = state.ui.openStep === null ? action.defaultStep : state.ui.openStep;
      const openStep = current === action.step ? '' : action.step;
      return { ...state, ui: { ...state.ui, openStep } };
    }
    case 'toolQuery':
      return { ...state, ui: { ...state.ui, toolQuery: action.value } };
    case 'toggleToolGroup': {
      const collapsed = { ...state.ui.toolCollapsed, [action.groupId]: !state.ui.toolCollapsed[action.groupId] };
      return { ...state, ui: { ...state.ui, toolCollapsed: collapsed } };
    }
    case 'editQuery':
      return {
        ...state,
        transient: bumpReset(
          { ...state.transient, errors: { ...state.transient.errors, jql: '' }, editingQuery: action.label },
          'jqlLabel',
          'jqlText',
        ),
      };
    case 'cancelEdit':
      return {
        ...state,
        transient: bumpReset(
          { ...state.transient, errors: { ...state.transient.errors, jql: '' }, editingQuery: null },
          'jqlLabel',
          'jqlText',
        ),
      };
    case 'clearError': {
      const errors = { ...state.transient.errors, [action.field]: '' };
      return { ...state, transient: { ...state.transient, errors } };
    }
    default:
      return state;
  }
}

export function sidebarReducer(state: SidebarState, action: SidebarAction): SidebarState {
  if (action.type === 'host') {
    return handleHostEvent(state, action.event);
  }
  return handleUiAction(state, action.action);
}

export const eventHandling = {
  'github.state': 'handled',
  'github.addResult': 'handled',
  'github.operationResult': 'ignored',
  'jira.state': 'handled',
  'jira.connectionResult': 'handled',
  'jira.currentUserResult': 'handled',
  'jira.teamMemberResult': 'handled',
  'jira.queryResult': 'handled',
  'jira.updateQueryResult': 'handled',
  'jira.operationResult': 'ignored',
  'dashboard.inboxState': 'handled',
  'session.status': 'handled',
  'ai.state': 'handled',
  'analysis.analyzing': 'ignored',
  'analysis.result': 'ignored',
  'analysis.unavailable': 'ignored',
  'analysis.snapshot': 'ignored',
  'nav.showTab': 'handled',
} as const satisfies Record<HostEvent['command'], 'handled' | 'ignored'>;