import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import { itemTitleText } from '../../items/itemModel';
import { timeUntil } from '../../shared/time';
import type { DashboardState } from '../state';

export interface SnoozedGroupProps {
  state: DashboardState;
  now: number;
  onToggleGroup: () => void;
  onUnsnooze: (key: string) => void;
}

export function SnoozedGroup({ state, onToggleGroup, onUnsnooze, now }: SnoozedGroupProps) {
  const snoozed = state.host.inbox?.snoozed || [];
  if (!snoozed.length) return null;
  const open = !!state.ui.open.snoozed;
  return (
    <div class="group">
      <button type="button" class="group-head" aria-expanded={open} onClick={onToggleGroup}>
        <Icon name={open ? 'chevronDown' : 'chevronRight'} />
        <Icon name="snooze" />
        <span>Snoozed</span>
        <span class="count">{snoozed.length}</span>
      </button>
      {open ? (
        <div class="list">
          {snoozed.map((entry) => (
            <div key={entry.snoozeKey} class="snoozed-row">
              <Icon name={entry.item.jiraTask ? 'ticket' : 'pr'} />
              <span class="snoozed-title">{itemTitleText(entry.item)}</span>
              <span class="muted small">back {timeUntil(entry.until, now)}</span>
              <Button variant="ghost" onClick={() => onUnsnooze(entry.snoozeKey)}>Unsnooze</Button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}