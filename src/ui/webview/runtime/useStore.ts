import { useEffect, useState } from 'preact/hooks';
import type { Store } from '../shared/store';

export function useStore<S, A, R>(
  store: Store<S, A>,
  select: (state: S) => R,
  isEqual: (a: R, b: R) => boolean = Object.is,
): R {
  const [selected, setSelected] = useState(() => select(store.get()));

  useEffect(() => {
    return store.subscribe(() => {
      const next = select(store.get());
      setSelected((prev) => (isEqual(prev, next) ? prev : next));
    });
  }, [store, select, isEqual]);

  return selected;
}