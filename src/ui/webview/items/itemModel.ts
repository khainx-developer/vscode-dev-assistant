import { isAutomationIdentity } from '../../../services/attention/commentAttention';
import { REASON_LABELS } from '../../../services/attention/reasonLabels';
import type { SnoozeOption } from '../../../services/attention/snooze';
import type { AttentionInboxItem } from '../../../services/attention/attentionInboxBuilder';
import type { CommentSummary, PullRequestSummary, ReviewSummary } from '../../../shared/githubTypes';
import type { JiraTask } from '../../../shared/jiraTypes';

export interface ChipModel {
  label: string;
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  title?: string;
}

export type PullRequestLike = Pick<
  PullRequestSummary,
  'reviews' | 'draft' | 'checkStatus' | 'repoKey' | 'number' | 'title' | 'url' | 'author' | 'comments'
>;

const LEGACY_GITHUB_REASONS: Record<string, { label: string; tone: ChipModel['tone']; explanation?: string }> = {
  new_activity: { label: 'New activity', tone: 'info' },
  waiting_for_review: { label: 'Waiting for review', tone: 'warning' },
  needs_my_review: { label: 'Needs your review', tone: 'warning' },
  merged: { label: 'Merged', tone: 'success' },
};

const CHECK_LABELS: Record<string, [string, ChipModel['tone']]> = {
  SUCCESS: ['Checks passing', 'success'],
  FAILURE: ['Checks failing', 'danger'],
  ERROR: ['Checks errored', 'danger'],
  PENDING: ['Checks running', 'warning'],
  EXPECTED: ['Checks pending', 'warning'],
};

export const SNOOZE_OPTIONS: ReadonlyArray<{ id: SnoozeOption; label: string }> = [
  { id: '1h', label: 'For 1 hour' },
  { id: 'laterToday', label: 'Until later today' },
  { id: 'tomorrow', label: 'Until tomorrow morning' },
];

export function reasonInfo(reason: string): { label: string; tone: ChipModel['tone']; explanation?: string } {
  return (
  (REASON_LABELS as Record<string, { label: string; tone: ChipModel['tone']; explanation?: string }>)[reason]
    || LEGACY_GITHUB_REASONS[reason]
    || { label: String(reason).replace(/[-_]/g, ' '), tone: 'neutral' }
  );
}

export function reasonChipModels(reasons: string[], counts: Record<string, number | undefined> = {}): ChipModel[] {
  return reasons.map((reason) => {
    const info = reasonInfo(reason);
    const count = counts[reason] ? ` (${counts[reason]})` : '';
    return { label: info.label + count, tone: info.tone, title: info.explanation || '' };
  });
}

function latestReviewsByAuthor(reviews: ReviewSummary[] | undefined): ReviewSummary[] {
  const latestByAuthor = new Map<string, ReviewSummary>();
  for (const review of reviews || []) {
    const existing = latestByAuthor.get(review.author);
    if (!existing || new Date(review.submittedAt) > new Date(existing.submittedAt)) {
      latestByAuthor.set(review.author, review);
    }
  }
  return [...latestByAuthor.values()];
}

export function approvedReviewers(pr?: PullRequestLike): string[] {
  return latestReviewsByAuthor(pr?.reviews)
    .filter((review) => review.state === 'APPROVED')
    .map((review) => review.author)
    .filter(Boolean);
}

export function approvalChipLabel(approvers: string[]): string {
  if (!approvers.length) return '';
  if (approvers.length === 1) return `${approvers[0]} approved`;
  if (approvers.length === 2) return `${approvers[0]}, ${approvers[1]} approved`;
  return `${approvers[0]}, ${approvers[1]} +${approvers.length - 2} approved`;
}

export function prStatusChipModels(pr: PullRequestLike, reasons: string[] = []): ChipModel[] {
  const chips: ChipModel[] = [];
  if (pr.draft) chips.push({ label: 'Draft', tone: 'neutral' });
  const failing = pr.checkStatus === 'FAILURE' || pr.checkStatus === 'ERROR';
  if (pr.checkStatus && CHECK_LABELS[pr.checkStatus] && !(failing && reasons.includes('pr-checks-failing'))) {
    const [label, tone] = CHECK_LABELS[pr.checkStatus];
    chips.push({ label, tone });
  }
  const approvers = approvedReviewers(pr);
  if (approvers.length) {
    chips.push({ label: approvalChipLabel(approvers), tone: 'success', title: approvers.join(', ') });
  }
  return chips;
}

export function snoozeKeyOf(item: { key: string }): string {
  return String(item.key).split('|')[0];
}

export function itemTitleText(item: AttentionInboxItem): string {
  if (item.jiraTask) return `${item.jiraTask.key} ${item.jiraTask.summary}`;
  if (item.pr) return `#${item.pr.number} ${item.pr.title}`;
  return 'Attention item';
}

export function dueReason(dueDate: string | null | undefined): string | null {
  if (!dueDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;
  const diffDays = Math.round((due.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) return 'jira-overdue';
  if (diffDays === 0) return 'jira-due-today';
  if (diffDays === 1) return 'jira-due-tomorrow';
  return null;
}

export function humanComments(comments: CommentSummary[] | undefined): CommentSummary[] {
  return (comments || [])
    .filter((comment) => !isAutomationIdentity(comment.author))
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

export function jiraCommentForCard(item: AttentionInboxItem) {
  if (item.jiraLatestUnreadComment) return { comment: item.jiraLatestUnreadComment, prefix: 'Jira · ' };
  if (item.jiraLatestAwaitingComment) return { comment: item.jiraLatestAwaitingComment, prefix: 'Jira · ' };
  return null;
}

export function prCommentForCard(item: AttentionInboxItem) {
  if (item.prLatestUnreadComment) return item.prLatestUnreadComment;
  if (item.prLatestAwaitingComment) return item.prLatestAwaitingComment;
  return null;
}

export function relatedCommentForCard(related: { latestUnreadComment?: unknown; latestAwaitingComment?: unknown }) {
  if (related.latestUnreadComment) return related.latestUnreadComment;
  if (related.latestAwaitingComment) return related.latestAwaitingComment;
  return null;
}

export function truncateQuoteText(text: string, max = 220): string {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  return normalized.length > max ? `${normalized.slice(0, max)}…` : normalized;
}

export function jiraTaskPriorityClass(task: JiraTask): string {
  const due = dueReason(task.dueDate);
  const unread = task.commentAttention?.unreadCount || 0;
  if (due === 'jira-overdue') return ' p1';
  if (unread > 0) return ' p2';
  if (task.status === 'Review' || due) return ' p3';
  return '';
}