import type { AttentionInboxItem } from '../../../services/attention/attentionInboxBuilder';
import { Icon } from '../components/Icon';
import { Chip } from '../components/Chip';
import { relativeTime } from '../shared/time';
import { reasonChipModels } from './itemModel';

export interface CompactItemProps {
  item: AttentionInboxItem;
  now: number;
  onOpenPr: (repoKey: string, number: number, url: string) => void;
  onOpenJira: (url: string) => void;
}

export function CompactItem({ item, now, onOpenPr, onOpenJira }: CompactItemProps) {
  const task = item.jiraTask;
  const pr = item.pr;
  const chips = reasonChipModels(item.reasons.slice(0, 2));
  const url = task ? task.url : pr ? pr.url : '';
  const label = task ? `${task.key} ${task.summary}` : `${pr!.repoKey}#${pr!.number} ${pr!.title}`;

  const activate = () => {
    if (task) onOpenJira(url);
    else if (pr) onOpenPr(pr.repoKey, pr.number, url);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  };

  return (
    <div
      class={`compact-item p${item.priority}`}
      role="button"
      tabIndex={0}
      title={`${label} — open in browser`}
      onClick={activate}
      onKeyDown={onKeyDown}
    >
      <span class="compact-source">
        <Icon name={task ? 'ticket' : 'pr'} size="sm" />
      </span>
      <span class="compact-body">
        <span class="compact-title">
          <span class="key">{task ? task.key : `#${pr!.number}`}</span>
          {' '}
          {task ? task.summary : pr!.title}
        </span>
        <span class="chips">
          {chips.map((chip) => (
            <Chip key={chip.label} label={chip.label} tone={chip.tone} title={chip.title} />
          ))}
          {item.latestRelevantAt ? (
            <span class="item-time">{relativeTime(item.latestRelevantAt, now)}</span>
          ) : null}
        </span>
      </span>
    </div>
  );
}