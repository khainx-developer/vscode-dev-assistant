import type { AttentionInboxItem } from '../../../services/attention/attentionInboxBuilder';
import type { DashboardState } from './state';

function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>();
  return names
    .filter((name) => {
      const key = String(name || '').trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.localeCompare(b));
}

export function githubSignedIn(state: DashboardState): boolean {
  const status = state.host.status;
  if (!status) return false;
  const kind = status.github?.kind;
  return (
    kind === 'signedIn'
    || kind === 'ready'
    || kind === 'degraded'
    || ((kind === 'refreshing' || kind === 'rateLimited') && !!status.github.user)
  );
}

export function jiraConnected(state: DashboardState): boolean {
  const status = state.host.status;
  if (!status) return false;
  const kind = status.jira?.kind;
  return (
    kind === 'connected'
    || kind === 'ready'
    || ((kind === 'refreshing' || kind === 'error') && !!status.jira.siteUrl)
  );
}

export function monitoringPaused(state: DashboardState): boolean {
  return state.host.status?.monitoringEnabled === false;
}

export function isMine(state: DashboardState, item: AttentionInboxItem): boolean {
  const jira = state.host.jira;
  const github = state.host.github;
  const jiraMe = String(jira?.currentUser || '').trim().toLowerCase();
  const assignee = String(item.jiraTask?.assignee || '').trim().toLowerCase();
  if (jiraMe && assignee === jiraMe) return true;
  const githubMe = String(github?.me || '').trim().toLowerCase();
  if (!githubMe) return false;
  const prs = [item.pr, ...(item.relatedPRs || []).map((related) => related.pr)].filter(Boolean);
  return prs.some((pr) => String(pr!.author || '').trim().toLowerCase() === githubMe);
}

export interface JiraGroupView {
  id: string;
  label: string;
  assignees: string[];
  filter: string;
  tasks: import('../../../shared/jiraTypes').JiraTask[];
  total: number;
}

export function jiraGroups(state: DashboardState): JiraGroupView[] {
  const jira = state.host.jira;
  if (!jira?.connected) return [];
  return (jira.savedQueries || []).map((query, index) => {
    const tasks = jira.tasksByQuery?.[query.label] || [];
    const assignees = uniqueNames(tasks.map((task) => task.assignee).filter((name): name is string => !!name));
    let filter = state.ui.jiraFilters[query.label] || '';
    if (filter && !assignees.some((name) => name.toLowerCase() === filter.toLowerCase())) filter = '';
    const shown = filter
      ? tasks.filter((task) => String(task.assignee || '').toLowerCase() === filter.toLowerCase())
      : tasks;
    return { id: `jira-${index}`, label: query.label, assignees, filter, tasks: shown, total: tasks.length };
  });
}

export function effectiveTeamFilter(state: DashboardState): string {
  const github = state.host.github;
  const teammates = uniqueNames(
    (github?.monitoredAuthors || []).filter((author) => author.status === 'valid').map((author) => author.username),
  );
  const filter = state.ui.teamFilter;
  if (filter && !teammates.some((name) => name.toLowerCase() === filter.toLowerCase())) return '';
  return filter;
}

export function validTeammates(state: DashboardState): string[] {
  const github = state.host.github;
  return uniqueNames(
    (github?.monitoredAuthors || []).filter((author) => author.status === 'valid').map((author) => author.username),
  );
}

export function aiOn(state: DashboardState): boolean {
  const ai = state.host.ai;
  return !!ai && ai.provider !== 'none' && !!ai.selectedModelId;
}

export interface TileDefinition {
  view: DashboardUiView;
  label: string;
  value: string;
  sub: string;
  tone?: string;
}

export type DashboardUiView = DashboardState['ui']['view'];

export function tileDefinitions(state: DashboardState): TileDefinition[] {
  const inbox = state.host.inbox;
  const counts = inbox?.counts || { attention: 0, myPrs: 0, teamPrs: 0, myJira: 0, snoozed: 0 };
  const loading = !inbox || inbox.items === null;
  const gh = githubSignedIn(state);
  const jira = jiraConnected(state);
  return [
    {
      view: 'attention',
      label: 'Needs attention',
      value: loading ? '…' : String(counts.attention),
      sub: counts.snoozed ? `${counts.snoozed} snoozed` : 'Sorted by priority',
      tone: counts.attention > 0 ? 'danger' : '',
    },
    {
      view: 'myPrs',
      label: 'My PRs',
      value: gh ? String(counts.myPrs) : '—',
      sub: gh ? 'Open, authored by you' : 'GitHub not connected',
    },
    {
      view: 'teamPrs',
      label: 'Team PRs',
      value: gh ? String(counts.teamPrs) : '—',
      sub: gh ? 'From teammates you watch' : 'GitHub not connected',
    },
    {
      view: 'jira',
      label: 'My Jira',
      value: jira ? String(counts.myJira) : '—',
      sub: jira ? 'Tickets assigned to you' : 'Jira not connected',
    },
  ];
}

export function sectionCount(state: DashboardState, section: 'myPrs' | 'teamPrs' | 'jira'): number | null {
  if (section === 'myPrs') {
    if (!githubSignedIn(state)) return null;
    return (state.host.github?.attention?.myPRs || []).length;
  }
  if (section === 'teamPrs') {
    if (!githubSignedIn(state)) return null;
    return (state.host.github?.attention?.teamPRs || []).length;
  }
  if (!jiraConnected(state)) return null;
  return jiraGroups(state).reduce((sum, group) => sum + group.total, 0);
}