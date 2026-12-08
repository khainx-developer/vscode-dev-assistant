import type { PullRequestSummary } from '../../../../shared/githubTypes';
import { Empty } from '../../components/Empty';
import { PrItem } from '../../items/PrItem';
import { JiraItem } from '../../items/JiraItem';
import { effectiveTeamFilter, githubSignedIn, jiraConnected, jiraGroups, validTeammates } from '../selectors';
import type { SectionBodyComponentProps } from '../sectionTypes';

export type SectionBodyProps = SectionBodyComponentProps;

export function MyPrsBody({ state, now, onGithubSignIn, onOpenSetup, onToggleDetail, onOpenPr }: SectionBodyProps) {
  if (!githubSignedIn(state)) {
    return (
      <Empty
        icon="pr"
        title="Sign in to see pull requests that need your review."
        action={<button type="button" onClick={onGithubSignIn}>Sign in to GitHub</button>}
      />
    );
  }
  const items = state.host.github?.attention?.myPRs || [];
  if (!items.length) {
    return (
      <Empty
        icon="pr"
        title="No open pull requests of yours."
        text="DevMate only looks in the repositories you monitor."
        action={<button type="button" class="secondary" onClick={() => onOpenSetup('monitoring')}>Manage repositories</button>}
      />
    );
  }
  return (
    <div class="list">
      {items.map((item) => (
        <PrItem
          key={`${item.pr.repoKey}#${item.pr.number}`}
          attentionItem={item}
          expanded={!!state.ui.expanded[`pr:${item.pr.repoKey}#${item.pr.number}`]}
          now={now}
          onToggleDetail={onToggleDetail}
          onOpenPr={onOpenPr}
        />
      ))}
    </div>
  );
}

export function TeamPrsBody(props: SectionBodyProps) {
  const { state, now, onGithubSignIn, onOpenSetup, onToggleDetail, onOpenPr, onTeamFilter } = props;
  if (!githubSignedIn(state)) {
    return (
      <Empty
        icon="users"
        title="Sign in to GitHub to see your teammates’ pull requests."
        action={<button type="button" onClick={onGithubSignIn}>Sign in to GitHub</button>}
      />
    );
  }
  const teammates = validTeammates(state);
  const teamFilter = effectiveTeamFilter(state);
  const items = (state.host.github?.attention?.teamPRs || []).filter(
    (item) => !teamFilter || item.pr.author.toLowerCase() === teamFilter.toLowerCase(),
  );
  if (!teammates.length) {
    return (
      <Empty
        icon="users"
        title="No teammates added yet."
        text="Add GitHub usernames in Setup to track their pull requests here."
        action={<button type="button" class="secondary" onClick={() => onOpenSetup('monitoring')}>Add teammates</button>}
      />
    );
  }
  const filter = teammates.length > 1 ? (
    <div class="filter-row">
      <select id="teamFilter" aria-label="Filter team pull requests by teammate" value={teamFilter} onChange={(event) => onTeamFilter((event.currentTarget as HTMLSelectElement).value)}>
        <option value="">All teammates</option>
        {teammates.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
    </div>
  ) : null;

  return (
    <>
      {filter}
      {items.length ? (
        <div class="list">
          {items.map((item) => (
            <PrItem
              key={`${item.pr.repoKey}#${item.pr.number}`}
              attentionItem={item}
              expanded={!!state.ui.expanded[`pr:${item.pr.repoKey}#${item.pr.number}`]}
              now={now}
              onToggleDetail={onToggleDetail}
              onOpenPr={onOpenPr}
            />
          ))}
        </div>
      ) : (
        <Empty icon="users" title="No open pull requests from your teammates." />
      )}
    </>
  );
}

export function JiraBody({ state, now, onOpenSetup, onToggleDetail, onOpenJira, onOpenPr, onJiraFilter }: SectionBodyProps) {
  if (!jiraConnected(state)) {
    return (
      <Empty
        icon="ticket"
        title="Connect Jira to include tickets and due dates in your inbox."
        action={<button type="button" onClick={() => onOpenSetup('jira')}>Connect Jira</button>}
      />
    );
  }
  const groups = jiraGroups(state);
  if (!groups.length) {
    return (
      <Empty
        icon="ticket"
        title="No JQL queries yet."
        text="Add a query in Setup to choose which tickets to show."
        action={<button type="button" class="secondary" onClick={() => onOpenSetup('jira')}>Add a query</button>}
      />
    );
  }
  return (
    <>
      {groups.map((group) => (
        <div key={group.id} class="jira-group">
          <div class="section-head sub">
            <h3>
              {group.label}
              {' '}
              <span class="count">{group.tasks.length}</span>
            </h3>
            <span class="spacer" />
            {group.assignees.length > 1 ? (
              <select
                class="compact-select"
                aria-label={`Filter ${group.label} by assignee`}
                value={group.filter}
                onChange={(event) => onJiraFilter(group.label, (event.currentTarget as HTMLSelectElement).value)}
              >
                <option value="">All assignees</option>
                {group.assignees.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            ) : null}
          </div>
          {group.tasks.length ? (
            <div class="list">
              {group.tasks.map((task) => (
                <JiraItem
                  key={task.key}
                  task={task}
                  expanded={!!state.ui.expanded[`jira:${task.key}`]}
                  now={now}
                  onToggleDetail={onToggleDetail}
                  onOpenJira={onOpenJira}
                  onOpenPr={(pr: PullRequestSummary) => onOpenPr(pr.repoKey, pr.number, pr.url)}
                />
              ))}
            </div>
          ) : (
            <p class="muted small">No tickets match this query.</p>
          )}
        </div>
      ))}
    </>
  );
}