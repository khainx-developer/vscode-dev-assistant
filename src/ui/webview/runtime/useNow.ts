import { useEffect, useState } from 'preact/hooks';

const listeners = new Set<() => void>();
let tick = Date.now();
let interval: ReturnType<typeof setInterval> | undefined;
let onVisibilityChange: (() => void) | undefined;

function notify() {
  tick = Date.now();
  listeners.forEach((listener) => listener());
}

function stopTicker() {
  if (interval) {
    clearInterval(interval);
    interval = undefined;
  }
  if (onVisibilityChange && typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    onVisibilityChange = undefined;
  }
}

function ensureTicker() {
  if (interval || listeners.size === 0 || typeof document === 'undefined') return;
  interval = setInterval(() => {
    if (!document.hidden) notify();
  }, 60 * 1000);
  onVisibilityChange = () => {
    if (!document.hidden) notify();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
}

export function useNow(): number {
  const [now, setNow] = useState(tick);

  useEffect(() => {
    const listener = () => setNow(Date.now());
    listeners.add(listener);
    ensureTicker();
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) stopTicker();
    };
  }, []);

  return now;
}