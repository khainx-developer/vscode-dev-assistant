import type { ComponentChildren } from 'preact';

export interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost' | 'link';
  iconOnly?: boolean;
  children?: ComponentChildren;
  type?: 'button' | 'submit';
  class?: string;
  disabled?: boolean;
  title?: string;
  'aria-label'?: string;
  'aria-expanded'?: boolean;
  'aria-haspopup'?: boolean | 'menu';
  'data-snooze-toggle'?: string;
  onClick?: (event: MouseEvent) => void;
  onChange?: (event: Event) => void;
}

export function Button({
  variant,
  iconOnly,
  class: className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const classes = [
    variant === 'secondary' ? 'secondary' : '',
    variant === 'ghost' ? 'ghost' : '',
    variant === 'link' ? 'link' : '',
    iconOnly ? 'icon-only' : '',
    className || '',
  ].filter(Boolean).join(' ');
  return (
    <button type={type} class={classes || undefined} {...rest}>
      {children}
    </button>
  );
}