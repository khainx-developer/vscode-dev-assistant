import type { AnalysisActionView } from '../../../shared/messages';
import type { ActionTrackStatus } from '../../../services/analysis/actionTracker';
import type { CardAnalysisEntry } from '../dashboard/state';
import { Icon } from '../components/Icon';
import { Button } from '../components/Button';
import { relativeTime } from '../shared/time';

export interface AnalysisPanelProps {
  itemKey: string;
  entry: CardAnalysisEntry;
  detailOpen: boolean;
  unlocked: boolean;
  aiEnabled: boolean;
  now: number;
  onRunAnalysis: (key: string, force?: boolean) => void;
  onToggleDetail: (key: string) => void;
  onToggleDone: (key: string, actionKey: string, done: boolean) => void;
  onCopyPrompt: (key: string, index: number) => void;
  onCopyDraft: (key: string, index: number) => void;
  onOpenLink: (url: string) => void;
}

function actionRow(
  action: AnalysisActionView,
  itemKey: string,
  index: number,
  actionStatus: Record<string, ActionTrackStatus> | undefined,
  props: AnalysisPanelProps,
) {
  if (action.kind === 'none') {
    return (
      <div key={`${itemKey}-${index}`} class="analysis-action">
        <span class="analysis-action-mark muted" aria-hidden="true">–</span>
        <div class="analysis-action-body">
          <div class="analysis-action-title">{action.title}</div>
          {action.detail ? <p class="muted small">{action.detail}</p> : null}
        </div>
      </div>
    );
  }

  const status = actionStatus?.[action.actionKey] || 'open';
  if (status === 'dropped') return null;

  const done = status === 'done';
  const progress = status === 'progress';
  const checkboxId = `analysis-done-${itemKey}-${index}`.replace(/[^a-zA-Z0-9_-]/g, '_');

  return (
    <div key={`${itemKey}-${index}`} class={`analysis-action${done ? ' is-done' : ''}${progress ? ' is-progress' : ''}`}>
      <label class="analysis-action-mark" for={checkboxId}>
        <input
          type="checkbox"
          id={checkboxId}
          checked={done}
          aria-label={done ? `Mark ${action.title} as not done` : `Mark ${action.title} as done`}
          onChange={(event) => props.onToggleDone(itemKey, action.actionKey, (event.currentTarget as HTMLInputElement).checked)}
        />
      </label>
      <div class="analysis-action-body">
        <div class="row wrap analysis-action-head">
          <div class="analysis-action-title">{action.title}</div>
          {progress ? <span class="analysis-progress muted small" aria-label="Progress detected">progress detected</span> : null}
          <span class="spacer" />
          <div class="analysis-action-buttons">
            {action.handoffPrompt ? (
              <Button variant="ghost" title="Copy editor-AI handoff prompt" onClick={() => props.onCopyPrompt(itemKey, index)}>
                <Icon name="copy" />
                Copy prompt
              </Button>
            ) : null}
            {action.draft ? (
              <Button variant="ghost" title="Copy draft reply" onClick={() => props.onCopyDraft(itemKey, index)}>
                <Icon name="copy" />
                Copy draft
              </Button>
            ) : null}
            {action.link && action.openLabel ? (
              <Button variant="secondary" aria-label={action.openLabel} onClick={() => props.onOpenLink(action.link!)}>
                <Icon name="external" />
                {action.openLabel}
              </Button>
            ) : null}
          </div>
        </div>
        {action.detail ? <p class="muted small">{action.detail}</p> : null}
        {action.findings?.length ? (
          <ul class="analysis-findings">
            {action.findings.map((finding) => (
              <li key={finding.label} class="analysis-finding">
                <span class="analysis-finding-label">{finding.label}</span>
                {finding.where ? ` ${finding.where}` : ''}
                {finding.why ? `  ${finding.why}` : ''}
              </li>
            ))}
          </ul>
        ) : null}
        {action.checklist?.length ? (
          <ul class="analysis-checklist">
            {action.checklist.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}
        {action.draft ? (
          <div class="analysis-draft muted small">
            {action.draft.length > 280 ? `${action.draft.slice(0, 280)}…` : action.draft}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function AnalysisPanel(props: AnalysisPanelProps) {
  const { itemKey, entry, detailOpen, unlocked, aiEnabled, now, onRunAnalysis } = props;
  if (!aiEnabled || !unlocked || !detailOpen) return null;
  if (!entry) return null;

  if (entry.status === 'analyzing') {
    return (
      <div class="analysis-panel" aria-live="polite" aria-busy="true">
        <div class="analysis-head">
          <strong>What to do</strong>
          <span class="muted small">Analyzing…</span>
        </div>
      </div>
    );
  }

  if (entry.status === 'unavailable') {
    const reason = entry.reason && entry.reason !== 'cancelled' ? entry.reason : 'Analysis unavailable';
    return (
      <div class="analysis-panel" aria-live="polite">
        <div class="analysis-head">
          <strong>What to do</strong>
        </div>
        <p class="muted small">{reason}</p>
        <div class="item-actions">
          <Button variant="ghost" onClick={() => onRunAnalysis(itemKey)}>
            <Icon name="sparkle" />
            Analyze
          </Button>
        </div>
      </div>
    );
  }

  if ((entry.status !== 'ready' && entry.status !== 'stale') || !entry.analysis) return null;

  const analysis = entry.analysis;
  const stale = entry.status === 'stale';
  const actionStatus = entry.actionStatus || {};
  const openActions: { action: AnalysisActionView; index: number }[] = [];
  const doneActions: { action: AnalysisActionView; index: number }[] = [];
  (analysis.actions || []).forEach((action, index) => {
    const status = actionStatus[action.actionKey] || 'open';
    if (status === 'dropped') return;
    if (status === 'done') doneActions.push({ action, index });
    else openActions.push({ action, index });
  });

  return (
    <div class={`analysis-panel${stale ? ' is-stale' : ''}`} aria-live="polite">
      <div class="analysis-head">
        <strong>What to do</strong>
        {analysis.situation ? <span class="muted small analysis-situation">{analysis.situation}</span> : null}
        {stale ? <span class="muted small">Out of date</span> : null}
      </div>
      <div class="analysis-actions">
        {openActions.length
          ? openActions.map(({ action, index }) => actionRow(action, itemKey, index, actionStatus, props))
          : doneActions.length
            ? null
            : <p class="muted small">Nothing to do.</p>}
      </div>
      {doneActions.length ? (
        <details class="analysis-done-group">
          <summary class="muted small">Done ({doneActions.length})</summary>
          <div class="analysis-actions analysis-actions-done">
            {doneActions.map(({ action, index }) => actionRow(action, itemKey, index, actionStatus, props))}
          </div>
        </details>
      ) : null}
      <div class="analysis-foot row wrap">
        <span class="muted small">
          Analyzed {relativeTime(analysis.analyzedAt, now)} · confidence {analysis.confidence === 'low' ? 'low' : analysis.confidence}
        </span>
        <span class="spacer" />
        <Button variant="ghost" title="Re-run analysis for this card" onClick={() => onRunAnalysis(itemKey, true)}>
          Re-analyze
        </Button>
      </div>
    </div>
  );
}