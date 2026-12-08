import { useCallback, useRef } from 'preact/hooks';
import type { HostEvent, WebviewCommand } from '../../../shared/messages';
import type { Bridge } from '../runtime/bridge';
import { BridgeContext } from '../runtime/BridgeContext';
import { useNow } from '../runtime/useNow';
import { useStore } from '../runtime/useStore';
import type { Store } from '../shared/store';
import { DEFAULT_TOOL_CATEGORIES, type SidebarBootData } from './boot';
import type { SidebarAction, SidebarState, SidebarTab, SidebarUiAction } from './state';
import { HomeTab } from './tabs/Home';
import { SetupTab } from './tabs/Setup';
import { ToolsTab } from './tabs/Tools';

const TABS: ReadonlyArray<{ id: SidebarTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'tools', label: 'Tools' },
  { id: 'setup', label: 'Setup' },
];

export interface SidebarAppProps {
  store: Store<SidebarState, SidebarAction>;
  bridge: Bridge<WebviewCommand, HostEvent>;
  boot: SidebarBootData;
}

export function SidebarApp({ store, bridge, boot }: SidebarAppProps) {
  const state = useStore(store, (value) => value);
  const now = useNow();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const dispatchUi = useCallback((action: SidebarUiAction) => {
    store.dispatch({ type: 'ui', action });
  }, [store]);

  const setTab = (tab: SidebarTab) => {
    dispatchUi({ kind: 'tab', tab });
  };

  const onTabKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const index = TABS.findIndex((tab) => tab.id === state.ui.tab);
      const next = TABS[(index + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
      setTab(next.id);
      tabRefs.current[next.id]?.focus();
      event.preventDefault();
      return;
    }
    if (event.key === 'Home') {
      setTab(TABS[0].id);
      tabRefs.current[TABS[0].id]?.focus();
      event.preventDefault();
      return;
    }
    if (event.key === 'End') {
      setTab(TABS[TABS.length - 1].id);
      tabRefs.current[TABS[TABS.length - 1].id]?.focus();
      event.preventDefault();
    }
  };

  const setup = state.host.status?.setup;
  const setupBadge = setup && setup.completed < setup.required ? setup.required - setup.completed : 0;
  const tools = boot.tools || [];
  const categories = boot.toolCategories?.length ? boot.toolCategories : DEFAULT_TOOL_CATEGORIES;

  return (
    <BridgeContext.Provider value={bridge}>
      <nav class="tabs" role="tablist" aria-label="DevMate Kit">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            ref={(element) => {
              tabRefs.current[tab.id] = element;
            }}
            aria-selected={state.ui.tab === tab.id ? 'true' : 'false'}
            tabIndex={state.ui.tab === tab.id ? 0 : -1}
            onClick={() => setTab(tab.id)}
            onKeyDown={onTabKeyDown}
          >
            {tab.label}
            {tab.id === 'setup' && setupBadge ? (
              <span class="tab-badge" title="Setup steps remaining">
                {setupBadge}
              </span>
            ) : null}
          </button>
        ))}
      </nav>
      <div class="tab-panel" role="tabpanel" aria-labelledby={`tab-${state.ui.tab}`}>
        {state.ui.tab === 'tools' ? (
          <ToolsTab state={state} tools={tools} categories={categories} dispatchUi={dispatchUi} />
        ) : state.ui.tab === 'setup' ? (
          <SetupTab state={state} dispatchUi={dispatchUi} />
        ) : (
          <HomeTab state={state} now={now} dispatchUi={dispatchUi} />
        )}
      </div>
    </BridgeContext.Provider>
  );
}