import { iconPath } from '../shared/icons';

export interface IconProps {
  name: string;
  size?: string;
}

export function Icon({ name, size = 'sm' }: IconProps) {
  const path = iconPath(name);
  const sizeClass = size ? ` ${size}` : '';
  return (
    <span class={`icon${sizeClass}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: path }} />
    </span>
  );
}