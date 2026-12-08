import type { HostEvent, WebviewCommand } from '../../../shared/messages';

type VsCodeApi = ReturnType<typeof acquireVsCodeApi>;

let vscodeApi: VsCodeApi | undefined;

function getVsCodeApi(): VsCodeApi {
  if (!vscodeApi) {
    vscodeApi = acquireVsCodeApi();
  }
  return vscodeApi;
}

export interface Bridge<Out, In extends { command: string }> {
  post(message: Out): void;
  onMessage(handler: (message: In) => void): () => void;
  loadUiState<T extends object>(defaults: T): T;
  saveUiState(state: object): void;
  readBootData<T extends object>(): Partial<T>;
}

export function createBridge<Out, In extends { command: string }>(): Bridge<Out, In> {
  return {
    post: (message: Out) => {
      getVsCodeApi().postMessage(message);
    },
    onMessage: (handler: (message: In) => void) => {
      const listener = (event: MessageEvent) => {
        const message = event.data;
        if (message && typeof message.command === 'string') {
          handler(message as In);
        }
      };
      window.addEventListener('message', listener);
      return () => window.removeEventListener('message', listener);
    },
    loadUiState: <T extends object>(defaults: T): T => {
      try {
        const stored = getVsCodeApi().getState() as Partial<T> | null;
        return { ...defaults, ...(stored ?? {}) };
      } catch {
        return { ...defaults };
      }
    },
    saveUiState: (state: object) => {
      try {
        getVsCodeApi().setState(state);
      } catch {
        // Persisting UI state is a convenience only.
      }
    },
    readBootData: <T extends object>(): Partial<T> => {
      const element = document.getElementById('boot-data');
      if (!element) {
        return {};
      }
      try {
        return JSON.parse(element.textContent || '{}') as Partial<T>;
      } catch {
        return {};
      }
    },
  };
}

export const sessionBridge = createBridge<WebviewCommand, HostEvent>();