import type { SetupStep, SetupStepId } from '../../../services/session/setupStatus';
import type { SidebarState } from './state';
import type { SidebarTool } from './boot';

export interface ToolCategoryBoot {
  id: string;
  label: string;
}

export interface ToolGroupView {
  id: string;
  label: string;
  tools: SidebarTool[];
}

export function githubSignedIn(state: SidebarState): boolean {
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

export function jiraConnected(state: SidebarState): boolean {
  const status = state.host.status;
  if (!status) return false;
  const kind = status.jira?.kind;
  if (kind === 'connecting' && state.host.jira?.siteUrl) return true;
  return (
    kind === 'connected'
    || kind === 'ready'
    || ((kind === 'refreshing' || kind === 'error') && !!status.jira.siteUrl)
  );
}

export function githubPillKind(state: SidebarState): 'ok' | 'warn' | 'off' {
  const kind = state.host.status?.github?.kind;
  if (kind === 'degraded' || kind === 'rateLimited' || kind === 'error') return 'warn';
  if (githubSignedIn(state)) {
    return (state.host.github?.monitoredRepos || []).length ? 'ok' : 'warn';
  }
  return 'off';
}

export function jiraPillKind(state: SidebarState): 'ok' | 'warn' | 'off' {
  if (state.host.status?.jira?.kind === 'error') return 'warn';
  if (jiraConnected(state)) {
    return state.host.jira?.currentUser && (state.host.jira?.savedQueries || []).length ? 'ok' : 'warn';
  }
  return 'off';
}

export function aiOn(state: SidebarState): boolean {
  const provider = state.host.ai?.provider;
  return provider === 'vscodeLm' || provider === 'cursorCli';
}

export function defaultOpenStep(steps: SetupStep[]): SetupStepId | null {
  const next = steps.find((step) => step.state === 'attention' || step.state === 'todo');
  return next ? next.id : null;
}

export function toolMatches(tool: SidebarTool, query: string): boolean {
  return (
    !query
    || tool.title.toLowerCase().includes(query)
    || tool.description.toLowerCase().includes(query)
    || (tool.tags || []).some((tag) => tag.includes(query))
  );
}

export function toolGroups(
  tools: SidebarTool[],
  categories: ToolCategoryBoot[],
  query: string,
): ToolGroupView[] {
  const normalized = query.trim().toLowerCase();
  const knownIds = new Set(categories.map((cat) => cat.id));
  const groups: ToolGroupView[] = categories.map((cat) => ({
    id: cat.id,
    label: cat.label,
    tools: tools.filter((tool) => tool.category === cat.id && toolMatches(tool, normalized)),
  }));
  const unknownById = new Map<string, SidebarTool[]>();
  for (const tool of tools) {
    if (knownIds.has(tool.category) || !toolMatches(tool, normalized)) continue;
    const list = unknownById.get(tool.category) ?? [];
    list.push(tool);
    unknownById.set(tool.category, list);
  }
  for (const [id, unknownTools] of unknownById) {
    groups.push({ id, label: id, tools: unknownTools });
  }
  return groups.filter((group) => group.tools.length > 0);
}

export function effectiveOpenStep(state: SidebarState, steps: SetupStep[]): SetupStepId | '' | null {
  if (state.ui.openStep === null) {
    return defaultOpenStep(steps);
  }
  return state.ui.openStep;
}

export function workingHoursDaySet(state: SidebarState): Set<string> {
  const days = state.host.status?.workingHours?.days ?? ['mon', 'tue', 'wed', 'thu', 'fri'];
  return new Set(days);
}

export function canRemoveWorkingDay(state: SidebarState, dayId: string, nextDays: string[]): boolean {
  if (nextDays.length > 0) return true;
  return !workingHoursDaySet(state).has(dayId);
}