import { useEffect } from 'preact/hooks';
import type { RefObject } from 'preact';

export function useDismiss(active: boolean, onDismiss: () => void, anchor: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!active) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };

    const onPointerDown = (event: MouseEvent) => {
      const root = anchor.current;
      if (!root) return;
      if (!root.contains(event.target as Node)) {
        onDismiss();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [active, onDismiss, anchor]);
}