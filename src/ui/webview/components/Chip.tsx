import type { ChipModel } from '../items/itemModel';

export interface ChipProps extends ChipModel {}

export function Chip({ label, tone, title }: ChipProps) {
  return (
    <span class={`chip ${tone}`} title={title || undefined}>
      {label}
    </span>
  );
}