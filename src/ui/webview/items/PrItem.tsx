import type { AttentionItem } from '../../../shared/githubTypes';
import { Icon } from '../components/Icon';
import { Chip } from '../components/Chip';
import { Button } from '../components/Button';
import { relativeTime } from '../shared/time';
import { humanComments, prStatusChipModels, reasonChipModels } from './itemModel';
import { PrDetail } from './PrDetail';

export interface PrItemProps {
  attentionItem: AttentionItem;
  expanded: boolean;
  now: number;
  onToggleDetail: (key: string) => void;
  onOpenPr: (repoKey: string, number: number, url: string) => void;
}

export function PrItem({ attentionItem, expanded, now, onToggleDetail, onOpenPr }: PrItemProps) {
  const pr = attentionItem.pr;
  const key = `pr:${pr.repoKey}#${pr.number}`;
  const comments = humanComments(pr.comments);
  const latest = comments[0] || null;
  const urgent = attentionItem.reasons.some((reason) =>
    ['pr-changes-requested', 'pr-checks-failing', 'pr-merge-conflict', 'pr-stale'].includes(reason));

  return (
    <article class={`item${urgent ? ' p1' : ''}`} aria-label={`${pr.repoKey}#${pr.number} ${pr.title}`}>
      <span class="item-source">
        <Icon name="pr" />
      </span>
      <div class="item-main">
        <div class="row">
          <div class="item-title">
            <span class="key">{pr.repoKey}#{pr.number}</span>
            {pr.title}
          </div>
          <span class="spacer" />
          <span class="item-time">{relativeTime(pr.updatedAt, now)}</span>
        </div>
        <div class="item-meta">
          by {pr.author}
          {(pr.requestedReviewers || []).length ? ` · review requested from ${pr.requestedReviewers.join(', ')}` : ''}
        </div>
        <div class="chips">
          {reasonChipModels(attentionItem.reasons).map((chip) => (
            <Chip key={chip.label} {...chip} />
          ))}
          {prStatusChipModels(pr, attentionItem.reasons).map((chip) => (
            <Chip key={chip.label} {...chip} />
          ))}
        </div>
        <div class="item-actions">
          <Button
            variant="secondary"
            aria-label={`Open pull request ${pr.repoKey}#${pr.number} in the browser`}
            onClick={() => onOpenPr(pr.repoKey, pr.number, pr.url)}
          >
            <Icon name="external" />
            Open PR
          </Button>
          {latest ? (
            <Button variant="ghost" aria-expanded={expanded} onClick={() => onToggleDetail(key)}>
              <Icon name={expanded ? 'chevronDown' : 'chevronRight'} />
              Comments ({comments.length})
            </Button>
          ) : null}
        </div>
        {expanded ? (
          <div class="detail">
            <PrDetail pr={pr} now={now} />
          </div>
        ) : null}
      </div>
    </article>
  );
}