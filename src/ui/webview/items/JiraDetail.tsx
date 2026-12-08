import type { JiraTask } from '../../../shared/jiraTypes';
import type { PullRequestSummary } from '../../../shared/githubTypes';
import { Markdown } from '../components/Markdown';
import { Icon } from '../components/Icon';
import { Chip } from '../components/Chip';
import { Button } from '../components/Button';
import { htmlToText } from '../runtime/htmlToText';
import { relativeTime } from '../shared/time';
import { humanComments, prStatusChipModels } from './itemModel';

export interface JiraDetailProps {
  task: JiraTask;
  onOpenJira: (url: string) => void;
  onOpenPr: (pr: PullRequestSummary) => void;
  now: number;
}

export function JiraDetail({ task, onOpenJira, onOpenPr, now }: JiraDetailProps) {
  const comments = humanComments(task.comments);
  const subtasks = task.subtasks || [];
  const linked = task.prLink?.kind === 'linked' ? task.prLink.pr : null;
  const criteria = typeof task.acceptanceCriteria === 'string' ? task.acceptanceCriteria.trim() : '';

  return (
    <>
      {criteria ? (
        <section>
          <h4>Acceptance criteria</h4>
          <Markdown source={criteria} />
        </section>
      ) : null}
      {linked ? (
        <section>
          <h4>Linked pull request</h4>
          <div class="row wrap">
            <Icon name="pr" />
            <strong>
              {linked.repoKey}#{linked.number}
            </strong>
            {' '}
            {linked.title}
          </div>
          <div class="chips">
            <Chip label={linked.state.toLowerCase()} tone="neutral" />
            {prStatusChipModels(linked).map((chip) => (
              <Chip key={chip.label} {...chip} />
            ))}
          </div>
          <div class="item-actions">
            <Button variant="secondary" onClick={() => onOpenPr(linked)} aria-label={`Open pull request ${linked.repoKey}#${linked.number} in the browser`}>
              <Icon name="external" />
              Open PR
            </Button>
          </div>
        </section>
      ) : null}
      <section>
        <h4>Comments ({comments.length})</h4>
        {comments.length ? (
          comments.slice(0, 8).map((comment) => {
            const body = htmlToText(comment.body);
            const preview = body.length > 400 ? `${body.slice(0, 400)}…` : body;
            return (
              <div key={comment.id} class="detail-comment">
                <div class="detail-comment-meta">
                  {comment.author} · {relativeTime(comment.createdAt, now)}
                </div>
                <div class="detail-comment-body">{preview}</div>
              </div>
            );
          })
        ) : (
          <p class="muted small">No comments yet.</p>
        )}
      </section>
      <section>
        <h4>Subtasks ({subtasks.length})</h4>
        {subtasks.length ? (
          subtasks.map((subtask) => (
            <div
              key={subtask.key}
              class="subtask"
              role="button"
              tabIndex={0}
              title={`Open ${subtask.key} in Jira`}
              onClick={() => onOpenJira(subtask.url)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onOpenJira(subtask.url);
                }
              }}
            >
              <span class="key">{subtask.key}</span>
              <span class="subtask-summary">{subtask.summary}</span>
              <Chip label={subtask.status} tone="neutral" />
            </div>
          ))
        ) : (
          <p class="muted small">No subtasks.</p>
        )}
      </section>
    </>
  );
}