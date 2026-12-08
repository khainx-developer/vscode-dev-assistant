import type { AttentionInboxItem } from './attentionInboxBuilder';
import { reasonLabel } from './reasonLabels';
import { snoozeKeyFor } from './snooze';

export type KnownItems = Record<string, number>;

export const KNOWN_ITEM_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;

export interface NotificationPlan {
  newItems: AttentionInboxItem[];
  nextKnown: KnownItems;
}

export function planNotifications(
  known: KnownItems | null,
  items: AttentionInboxItem[],
  now: number,
): NotificationPlan {
  const nextKnown: KnownItems = {};
  if (known) {
    for (const [key, seenAt] of Object.entries(known)) {
      if (now - seenAt < KNOWN_ITEM_RETENTION_MS) nextKnown[key] = seenAt;
    }
  }

  const newItems: AttentionInboxItem[] = [];
  for (const item of items) {
    const key = snoozeKeyFor(item);
    if (known && nextKnown[key] === undefined) newItems.push(item);
    nextKnown[key] = now;
  }
  return { newItems, nextKnown };
}

export function itemTitle(item: AttentionInboxItem): string {
  if (item.jiraTask) return `${item.jiraTask.key} ${item.jiraTask.summary}`;
  if (item.pr) return `#${item.pr.number} ${item.pr.title}`;
  return 'Attention item';
}

export function itemUrl(item: AttentionInboxItem): string | undefined {
  return item.jiraTask?.url ?? item.pr?.url;
}

export function notificationMessage(newItems: AttentionInboxItem[]): string | null {
  if (newItems.length === 0) return null;
  if (newItems.length === 1) {
    const item = newItems[0];
    const reason = item.reasons[0] ? reasonLabel(item.reasons[0]).label : 'Needs attention';
    return `DevMate: ${reason} — ${truncate(itemTitle(item), 80)}`;
  }
  return `DevMate: ${newItems.length} items need your attention.`;
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
