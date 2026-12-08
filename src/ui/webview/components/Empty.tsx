import type { ComponentChildren } from 'preact';
import { Icon } from './Icon';

export interface EmptyProps {
  icon: string;
  title: string;
  text?: string;
  action?: ComponentChildren;
}

export function Empty({ icon: iconName, title, text, action }: EmptyProps) {
  return (
    <div class="empty">
      <span class="empty-icon">
        <Icon name={iconName} size="lg" />
      </span>
      <p class="empty-title">{title}</p>
      {text ? <p>{text}</p> : null}
      {action}
    </div>
  );
}