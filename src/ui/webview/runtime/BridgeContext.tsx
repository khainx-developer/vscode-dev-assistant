import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { HostEvent, WebviewCommand } from '../../../shared/messages';
import type { Bridge } from './bridge';

export const BridgeContext = createContext<Bridge<WebviewCommand, HostEvent> | null>(null);

export function useBridge(): Bridge<WebviewCommand, HostEvent> {
  const bridge = useContext(BridgeContext);
  if (!bridge) {
    throw new Error('useBridge requires BridgeContext');
  }
  return bridge;
}