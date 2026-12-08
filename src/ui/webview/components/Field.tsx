import type { ComponentChildren } from 'preact';

export interface FieldProps {
  label: string;
  htmlFor: string;
  children: ComponentChildren;
}

export function Field({ label, htmlFor, children }: FieldProps) {
  return (
    <>
      <label class="field-label" for={htmlFor}>
        {label}
      </label>
      {children}
    </>
  );
}