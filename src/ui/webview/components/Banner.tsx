import type { ComponentChildren } from 'preact';
import { Icon } from './Icon';

export interface BannerProps {
  icon: string;
  children: ComponentChildren;
  action?: ComponentChildren;
}

export function Banner({ icon: iconName, children, action }: BannerProps) {
  return (
    <div class="banner" role="status">
      <Icon name={iconName} />
      <div class="banner-body">{children}</div>
      {action}
    </div>
  );
}