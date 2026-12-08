import type { JiraTask } from '../../../shared/jiraTypes';
import { Icon } from '../components/Icon';
import { Chip } from '../components/Chip';
import { Button } from '../components/Button';
import { relativeTime } from '../shared/time';
import { dueReason, jiraTaskPriorityClass } from './itemModel';
import { JiraDetail } from './JiraDetail';
import type { PullRequestSummary } from '../../../shared/githubTypes';

export interface JiraItemProps {
  task: JiraTask;
  expanded: boolean;
  now: number;
  onToggleDetail: (key: string) => void;
  onOpenJira: (url: string) => void;
  onOpenPr: (pr: PullRequestSummary) => void;
}

function commentStateChip(state: string | undefined, prefix: string) {
  if (state === 'stale') return <Chip label={`${prefix} comments may be out of date`} tone="warning" />;
  if (state === 'unavailable') return <Chip label={`${prefix} comments unavailable`} tone="neutral" />;
  return null;
}

export function JiraItem({ task, expanded, now, onToggleDetail, onOpenJira, onOpenPr }: JiraItemProps) {
  const key = `jira:${task.key}`;
  const due = dueReason(task.dueDate);
  const unread = task.commentAttention?.unreadCount || 0;
  const prChip = task.prLink?.kind === 'linked'
    ? <Chip label={`PR #${task.prLink.pr.number} · ${task.prLink.pr.state.toLowerCase()}`} tone="success" />
    : task.prLink?.kind === 'no-match' ? <Chip label="No PR yet" tone="neutral" /> : null;

  return (
    <article class={`item${jiraTaskPriorityClass(task)}`} aria-label={`${task.key} ${task.summary}`}>
      <span class="item-source">
        <Icon name="ticket" />
      </span>
      <div class="item-main">
        <div class="row">
          <div class="item-title">
            <span class="key">{task.key}</span>
            {task.summary}
          </div>
          <span class="spacer" />
          {task.updatedAt ? <span class="item-time">{relativeTime(task.updatedAt, now)}</span> : null}
        </div>
        <div class="item-meta">{task.assignee || 'Unassigned'}</div>
        <div class="chips">
          <Chip label={task.status} tone="neutral" />
          {task.dueDate ? (
            <Chip
              label={`Due ${task.dueDate}`}
              tone={due === 'jira-overdue' ? 'danger' : due ? 'warning' : 'neutral'}
            />
          ) : null}
          {unread ? <Chip label={`${unread} unread comment${unread === 1 ? '' : 's'}`} tone="info" /> : null}
          {prChip}
          {commentStateChip(task.commentState, 'Jira')}
        </div>
        <div class="item-actions">
          <Button variant="secondary" aria-label={`Open ${task.key} in Jira`} onClick={() => onOpenJira(task.url)}>
            <Icon name="external" />
            Open in Jira
          </Button>
          <Button variant="ghost" aria-expanded={expanded} onClick={() => onToggleDetail(key)}>
            <Icon name={expanded ? 'chevronDown' : 'chevronRight'} />
            Details
          </Button>
        </div>
        {expanded ? (
          <div class="detail">
            <JiraDetail task={task} now={now} onOpenJira={onOpenJira} onOpenPr={onOpenPr} />
          </div>
        ) : null}
      </div>
    </article>
  );
}