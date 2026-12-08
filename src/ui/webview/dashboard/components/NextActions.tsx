import {
  NEXT_ACTIONS_DEFAULT_LIMIT,
  buildNextActions,
  limitNextActions,
} from '../../../../services/analysis/nextActions';
import type { AttentionInboxItem } from '../../../../services/attention/attentionInboxBuilder';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { SkeletonList } from '../../components/Skeleton';
import { aiOn } from '../selectors';
import type { AnalysisSnapshotEntry } from '../../../../shared/messages';
import type { CardAnalysisEntry, DashboardState } from '../state';

function snapshotEntries(analysisByKey: Record<string, CardAnalysisEntry>): Record<string, AnalysisSnapshotEntry | undefined> {
  const entries: Record<string, AnalysisSnapshotEntry | undefined> = {};
  for (const [key, entry] of Object.entries(analysisByKey)) {
    if (entry.status === 'ready' || entry.status === 'stale') {
      entries[key] = {
        status: entry.status,
        analysis: entry.analysis,
        actionStatus: entry.actionStatus || {},
      };
    }
  }
  return entries;
}

const NEXT_ACTION_KIND_LABELS: Record<string, string> = {
  'fix-ci': 'Fix CI',
  'code-change': 'Code change',
  'answer-question': 'Answer',
  reply: 'Reply',
  'review-context': 'Review',
  decide: 'Decide',
  'follow-up': 'Follow-up',
};

export interface NextActionsProps {
  state: DashboardState;
  visibleItems: AttentionInboxItem[] | null;
  onToggleGroup: () => void;
  onShowAll: () => void;
  onShowLess: () => void;
  onScrollToItem: (key: string) => void;
  onToggleDone: (key: string, actionKey: string, done: boolean) => void;
  onCopyPrompt: (key: string, index: number) => void;
  onOpenLink: (url: string) => void;
}

export function NextActions({
  state,
  visibleItems,
  onToggleGroup,
  onShowAll,
  onShowLess,
  onScrollToItem,
  onToggleDone,
  onCopyPrompt,
  onOpenLink,
}: NextActionsProps) {
  if (!aiOn(state)) return null;

  const open = state.ui.open.nextActions !== false;
  const rows = buildNextActions({
    items: visibleItems || [],
    analysisByKey: snapshotEntries(state.transient.analysisByKey),
  });
  const limited = state.ui.nextActionsShowAll
    ? { visible: rows, total: rows.length, truncated: false }
    : limitNextActions(rows, NEXT_ACTIONS_DEFAULT_LIMIT);
  const count = rows.length;

  let body;
  if (!visibleItems) {
    body = <SkeletonList count={2} />;
  } else if (count === 0) {
    body = <p class="muted small next-actions-empty">No analysed actions yet. Analyze a card or turn on automatic analysis.</p>;
  } else {
    const showAllButton = limited.truncated
      ? <Button variant="ghost" onClick={onShowAll}>Show all ({count})</Button>
      : state.ui.nextActionsShowAll && count > NEXT_ACTIONS_DEFAULT_LIMIT
        ? <Button variant="ghost" onClick={onShowLess}>Show less</Button>
        : null;
    body = (
      <>
        <div class="next-actions-list" role="list">
          {limited.visible.map((row) => {
            const kindLabel = NEXT_ACTION_KIND_LABELS[row.kind] || row.kind;
            const checkboxId = `next-action-done-${row.itemKey}-${row.actionIndex}`.replace(/[^a-zA-Z0-9_-]/g, '_');
            return (
              <div key={`${row.itemKey}-${row.actionIndex}`} class={`next-action-row analysis-action${row.status === 'progress' ? ' is-progress' : ''}`}>
                <label class="analysis-action-mark" for={checkboxId}>
                  <input
                    type="checkbox"
                    id={checkboxId}
                    aria-label={`Mark ${row.title} as done`}
                    onChange={(event) => onToggleDone(row.itemKey, row.actionKey, (event.currentTarget as HTMLInputElement).checked)}
                  />
                </label>
                <div class="analysis-action-body">
                  <div class="row wrap next-action-item">
                    <Button variant="ghost" class="next-action-jump" title="Show this card in the inbox" onClick={() => onScrollToItem(row.itemKey)}>
                      <span class="next-action-key">{row.itemDisplayKey}</span>
                      <span class="next-action-item-title">{row.itemTitle}</span>
                    </Button>
                    <Chip label={kindLabel} tone="neutral" />
                    {row.status === 'progress' ? (
                      <span class="analysis-progress muted small" aria-label="Progress detected">progress detected</span>
                    ) : null}
                  </div>
                  <div class="row wrap analysis-action-head">
                    <div class="analysis-action-title">{row.title}</div>
                    <span class="spacer" />
                    <div class="analysis-action-buttons">
                      {row.handoffPrompt ? (
                        <Button variant="ghost" title="Copy editor-AI handoff prompt" onClick={() => onCopyPrompt(row.itemKey, row.actionIndex)}>
                          <Icon name="copy" />
                          Copy prompt
                        </Button>
                      ) : null}
                      {row.link && row.openLabel ? (
                        <Button variant="secondary" aria-label={row.openLabel} onClick={() => onOpenLink(row.link!)}>
                          <Icon name="external" />
                          {row.openLabel}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {showAllButton}
      </>
    );
  }

  return (
    <div class="group next-actions">
      <button type="button" class="group-head" aria-expanded={open} onClick={onToggleGroup}>
        <Icon name={open ? 'chevronDown' : 'chevronRight'} />
        <Icon name="sparkle" />
        <span>Next actions</span>
        <span class="count">{count}</span>
      </button>
      {open ? <div class="next-actions-body">{body}</div> : null}
    </div>
  );
}