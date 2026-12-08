import type { ActionKind } from './types';

export function buildActionKey(kind: ActionKind, evidence: readonly string[]): string {
  const sorted = [...evidence].map((id) => id.trim()).filter(Boolean).sort();
  return `${kind}:${sorted.join(',')}`;
}
