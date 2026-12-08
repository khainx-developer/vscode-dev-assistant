import type { AttentionInboxItem } from '../../../services/attention/attentionInboxBuilder';
import type { GitHubViewState } from '../../../shared/githubTypes';
import type { JiraViewState } from '../../../shared/jiraTypes';
import type { CardAnalysisEntry } from '../dashboard/state';
import { Icon } from '../components/Icon';
import { Chip } from '../components/Chip';
import { Button } from '../components/Button';
import { htmlToText } from '../runtime/htmlToText';
import { relativeTime } from '../shared/time';
import {
  itemTitleText,
  jiraCommentForCard,
  prCommentForCard,
  prStatusChipModels,
  reasonChipModels,
  relatedCommentForCard,
  SNOOZE_OPTIONS,
  snoozeKeyOf,
  truncateQuoteText,
} from './itemModel';
import { AnalysisPanel } from './AnalysisPanel';
import { JiraDetail } from './JiraDetail';
import { PrDetail } from './PrDetail';
import type { RefObject } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

export interface AttentionItemContext {
  githubState: GitHubViewState | null;
  jiraState: JiraViewState | null;
}

export interface AttentionItemProps {
  item: AttentionInboxItem;
  ctx: AttentionItemContext;
  expanded: Record<string, boolean>;
  menuKey: string | null;
  snoozable: boolean;
  aiEnabled: boolean;
  analysis: Record<string, CardAnalysisEntry>;
  analysisUnlocked: Record<string, boolean>;
  analysisDetailOpen: Record<string, boolean>;
  now: number;
  flashToken?: number;
  snoozeMenuRef?: RefObject<HTMLSpanElement | null>;
  onToggleSnoozeMenu: (key: string) => void;
  onSnooze: (key: string, option: string) => void;
  onToggleDetail: (key: string) => void;
  onToggleAnalysisDetail: (key: string) => void;
  onRunAnalysis: (key: string, force?: boolean) => void;
  onToggleDone: (key: string, actionKey: string, done: boolean) => void;
  onCopyPrompt: (key: string, index: number) => void;
  onCopyDraft: (key: string, index: number) => void;
  onOpenLink: (url: string) => void;
  onOpenPr: (repoKey: string, number: number, url: string) => void;
  onOpenComment: (repoKey: string, number: number, url: string) => void;
  onOpenJira: (url: string) => void;
}

function commentStateChip(state: string | undefined, prefix: string) {
  if (state === 'stale') return <Chip label={`${prefix} comments may be out of date`} tone="warning" />;
  if (state === 'unavailable') return <Chip label={`${prefix} comments unavailable`} tone="neutral" />;
  return null;
}

export function AttentionItem(props: AttentionItemProps) {
  const {
    item,
    ctx,
    expanded,
    menuKey,
    snoozable,
    aiEnabled,
    analysis,
    analysisUnlocked,
    analysisDetailOpen,
    now,
    flashToken,
    snoozeMenuRef,
    onToggleSnoozeMenu,
    onSnooze,
    onToggleDetail,
    onToggleAnalysisDetail,
    onRunAnalysis,
    onToggleDone,
    onCopyPrompt,
    onCopyDraft,
    onOpenLink,
    onOpenPr,
    onOpenComment,
    onOpenJira,
  } = props;

  const articleRef = useRef<HTMLElement>(null);
  const task = item.jiraTask;
  const pr = item.pr;
  const related = item.relatedPRs || [];
  const isExpanded = !!expanded[item.key];
  const visibleReasons = related.length > 0 ? item.reasons.filter((reason) => reason.startsWith('jira-')) : item.reasons;
  const counts = { 'jira-unread-comment': item.jiraUnreadCount, 'pr-unread-comment': item.prUnreadCount };
  const snoozeKey = snoozeKeyOf(item);
  const menuOpen = menuKey === snoozeKey;

  useEffect(() => {
    if (!flashToken || !articleRef.current) return;
    const card = articleRef.current;
    card.classList.remove('item-flash');
    void card.offsetWidth;
    card.classList.add('item-flash');
    const timer = window.setTimeout(() => card.classList.remove('item-flash'), 1200);
    return () => window.clearTimeout(timer);
  }, [flashToken, item.key]);

  useEffect(() => {
    if (!menuOpen) return;
    const menu = snoozeMenuRef?.current?.querySelector('.menu [role="menuitem"]') as HTMLElement | null;
    menu?.focus();
  }, [menuOpen, snoozeMenuRef]);

  const jiraCardComment = jiraCommentForCard(item);
  const prCardComment = related.length === 0 ? prCommentForCard(item) : null;
  const jiraOnRelated = !!(task && related.length);
  const analysisEntry = analysis[item.key];
  const analyzing = analysisEntry?.status === 'analyzing';
  const unlocked = !!analysisUnlocked[item.key];
  const detailOpen = !!analysisDetailOpen[item.key];
  const hasStoredAnalysis = analysisEntry?.status === 'ready' || analysisEntry?.status === 'stale';

  const sourceKey = pr ? `github:${pr.repoKey}#${pr.number}` : '';

  return (
    <article
      ref={articleRef}
      class={`item p${item.priority}`}
      data-item-key={item.key}
      aria-label={itemTitleText(item)}
    >
      <span class="item-source" title={task ? 'Jira ticket' : 'Pull request'}>
        <Icon name={task ? 'ticket' : 'pr'} />
      </span>
      <div class="item-main">
        <div class="row">
          <div class="item-title">
            {task ? (
              <>
                <span class="key">{task.key}</span>
                {task.summary}
              </>
            ) : pr ? (
              <>
                <span class="key">{pr.repoKey}#{pr.number}</span>
                {pr.title}
              </>
            ) : null}
          </div>
          <span class="spacer" />
          {item.latestRelevantAt ? (
            <span class="item-time" title={new Date(item.latestRelevantAt).toLocaleString()}>
              {relativeTime(item.latestRelevantAt, now)}
            </span>
          ) : null}
        </div>
        <div class="item-meta">
          {task
            ? [task.status, task.assignee || 'Unassigned', task.dueDate ? `due ${task.dueDate}` : null].filter(Boolean).join(' · ')
            : pr ? `by ${pr.author}${pr.draft ? ' · draft' : ''}` : ''}
        </div>
        <div class="chips">
          {reasonChipModels(visibleReasons, counts).map((chip) => (
            <Chip key={`${chip.label}-${chip.tone}`} {...chip} />
          ))}
          {pr ? prStatusChipModels(pr, visibleReasons).map((chip) => (
            <Chip key={`pr-${chip.label}`} {...chip} />
          )) : null}
          {pr ? commentStateChip(ctx.githubState?.commentStatusBySource?.[sourceKey], 'PR') : null}
          {task ? commentStateChip(task.commentState, 'Jira') : null}
        </div>
        {task && (task.blockedBy || []).length ? (
          <div class="item-quote muted small">
            Blocked by{' '}
            {(task.blockedBy || []).map((blocker, index) => (
              <>
                {index > 0 ? ', ' : ''}
                <Button
                  key={blocker.key}
                  variant="ghost"
                  class="key"
                  title={blocker.summary || blocker.key}
                  aria-label={`Open blocking issue ${blocker.key} in Jira`}
                  onClick={() => onOpenJira(blocker.url)}
                >
                  {blocker.key}
                </Button>
              </>
            ))}
          </div>
        ) : null}
        {jiraCardComment ? (
          <div class="item-quote">
            <strong>
              {jiraCardComment.prefix}
              {jiraCardComment.comment.authorIdentity}:
            </strong>
            {' '}
            {truncateQuoteText(htmlToText(jiraCardComment.comment.bodyText))}
          </div>
        ) : null}
        {prCardComment ? (
          <div class="item-quote">
            <strong>{prCardComment.authorIdentity}:</strong>
            {' '}
            {truncateQuoteText(prCardComment.bodyText)}
          </div>
        ) : null}
        {related.length ? (
          <div class="related-list">
            {related.map((entry, index) => {
              const relatedPr = entry.pr;
              const relatedSourceKey = `github:${relatedPr.repoKey}#${relatedPr.number}`;
              const relatedComment = relatedCommentForCard(entry);
              return (
                <div key={relatedSourceKey} class="related">
                  <div class="row wrap">
                    <Icon name="pr" />
                    <span class="related-title">
                      {relatedPr.repoKey}#{relatedPr.number} {relatedPr.title}
                    </span>
                    <span class="muted small">by {relatedPr.author}</span>
                  </div>
                  <div class="chips">
                    {reasonChipModels(entry.reasons, { 'pr-unread-comment': entry.unreadCount }).map((chip) => (
                      <Chip key={chip.label} {...chip} />
                    ))}
                    {prStatusChipModels(relatedPr, entry.reasons).map((chip) => (
                      <Chip key={chip.label} {...chip} />
                    ))}
                    {commentStateChip(ctx.githubState?.commentStatusBySource?.[relatedSourceKey], 'PR')}
                  </div>
                  {relatedComment ? (
                    <div class="item-quote">
                      <strong>{(relatedComment as { authorIdentity: string; bodyText: string }).authorIdentity}:</strong>
                      {' '}
                      {truncateQuoteText((relatedComment as { bodyText: string }).bodyText)}
                    </div>
                  ) : null}
                  <div class="item-actions">
                    <Button
                      variant="secondary"
                      aria-label={`Open pull request ${relatedPr.repoKey}#${relatedPr.number} in the browser`}
                      onClick={() => onOpenPr(relatedPr.repoKey, relatedPr.number, relatedPr.url)}
                    >
                      <Icon name="external" />
                      Open PR
                    </Button>
                    {index === 0 && jiraOnRelated && task ? (
                      <Button variant="secondary" aria-label={`Open ${task.key} in Jira`} onClick={() => onOpenJira(task.url)}>
                        <Icon name="external" />
                        Open in Jira
                      </Button>
                    ) : null}
                    {relatedComment ? (
                      <Button
                        variant="secondary"
                        aria-label={`Open the latest comment on ${relatedPr.repoKey}#${relatedPr.number}`}
                        onClick={() => onOpenComment(relatedPr.repoKey, relatedPr.number, (relatedComment as { url: string }).url)}
                      >
                        <Icon name="comment" />
                        Open comment
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
        <div class="item-actions">
          {task && !jiraOnRelated ? (
            <Button variant="secondary" aria-label={`Open ${task.key} in Jira`} onClick={() => onOpenJira(task.url)}>
              <Icon name="external" />
              Open in Jira
            </Button>
          ) : null}
          {pr ? (
            <Button variant="secondary" aria-label={`Open pull request ${pr.repoKey}#${pr.number} in the browser`} onClick={() => onOpenPr(pr.repoKey, pr.number, pr.url)}>
              <Icon name="external" />
              Open PR
            </Button>
          ) : null}
          {pr && prCardComment ? (
            <Button
              variant="secondary"
              aria-label={`Open the latest comment on ${pr.repoKey}#${pr.number}`}
              onClick={() => onOpenComment(pr.repoKey, pr.number, prCardComment.url)}
            >
              <Icon name="comment" />
              Open comment
            </Button>
          ) : null}
          {snoozable ? (
            <span class="menu-anchor" ref={snoozeMenuRef}>
              <Button
                variant="ghost"
                data-snooze-toggle={snoozeKey}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                title="Hide this item for a while"
                onClick={() => onToggleSnoozeMenu(snoozeKey)}
              >
                <Icon name="snooze" />
                Snooze
              </Button>
              {menuOpen ? (
                <div class="menu" role="menu">
                  {SNOOZE_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitem"
                      onClick={() => onSnooze(snoozeKey, option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </span>
          ) : null}
          {aiEnabled ? (
            <>
              <Button
                variant="ghost"
                disabled={analyzing}
                title={
                  unlocked && hasStoredAnalysis
                    ? 'Re-run analysis for this card'
                    : 'Analyze this card only: situation, actions, drafts and editor prompts'
                }
                onClick={() => onRunAnalysis(item.key, unlocked && hasStoredAnalysis)}
              >
                <Icon name="sparkle" />
                {analyzing ? 'Analyzing…' : unlocked && hasStoredAnalysis ? 'Re-analyze' : 'Analyze'}
              </Button>
              {unlocked && hasStoredAnalysis ? (
                <Button
                  variant="ghost"
                  aria-expanded={detailOpen}
                  title={detailOpen ? 'Hide analysis detail on this card' : 'Show analysis detail on this card'}
                  onClick={() => onToggleAnalysisDetail(item.key)}
                >
                  {detailOpen ? 'Hide analysis' : 'Show analysis'}
                </Button>
              ) : null}
            </>
          ) : null}
          {task || (pr && (pr.comments || []).length) ? (
            <Button variant="ghost" aria-expanded={isExpanded} onClick={() => onToggleDetail(item.key)}>
              <Icon name={isExpanded ? 'chevronDown' : 'chevronRight'} />
              Details
            </Button>
          ) : null}
        </div>
        <AnalysisPanel
          itemKey={item.key}
          entry={analysisEntry}
          detailOpen={detailOpen}
          unlocked={unlocked}
          aiEnabled={aiEnabled}
          now={now}
          onRunAnalysis={onRunAnalysis}
          onToggleDetail={onToggleAnalysisDetail}
          onToggleDone={onToggleDone}
          onCopyPrompt={onCopyPrompt}
          onCopyDraft={onCopyDraft}
          onOpenLink={onOpenLink}
        />
        {isExpanded ? (
          <div class="detail">
            {task ? (
              <JiraDetail
                task={task}
                now={now}
                onOpenJira={onOpenJira}
                onOpenPr={(linked) => onOpenPr(linked.repoKey, linked.number, linked.url)}
              />
            ) : pr ? (
              <PrDetail pr={pr} now={now} />
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}