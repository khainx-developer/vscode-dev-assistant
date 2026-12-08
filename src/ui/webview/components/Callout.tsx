import { Icon } from './Icon';
import { Button } from './Button';

export interface CalloutProps {
  icon: string;
  text: string;
  actionLabel: string;
  onAction: () => void;
  actionDisabled?: boolean;
}

export function Callout({ icon: iconName, text, actionLabel, onAction, actionDisabled }: CalloutProps) {
  return (
    <div class="callout">
      <Icon name={iconName} />
      <span class="callout-text">{text}</span>
      <Button variant="secondary" onClick={onAction} disabled={actionDisabled}>
        {actionLabel}
      </Button>
    </div>
  );
}