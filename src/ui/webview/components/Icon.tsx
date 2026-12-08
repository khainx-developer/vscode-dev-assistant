import { ICON_PATHS } from '../shared/icons';

export interface IconProps {
  name: string;
  size?: string;
}

export function Icon({ name, size = 'sm' }: IconProps) {
  const path = ICON_PATHS[name] ?? ICON_PATHS.circle;
  const sizeClass = size ? ` ${size}` : '';
  return (
    <span class={`icon${sizeClass}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: path }} />
    </span>
  );
}