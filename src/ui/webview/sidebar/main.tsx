import { render } from 'preact';
import { sessionBridge } from '../runtime/bridge';
import { createStore } from '../shared/store';
import { DEFAULT_TOOL_CATEGORIES, type SidebarBootData } from './boot';
import { SidebarApp } from './SidebarApp';
import { defaultSidebarUi, initialSidebarState, sidebarReducer } from './state';
import './sidebar.css';

const boot = sessionBridge.readBootData<SidebarBootData>();

const ui = sessionBridge.loadUiState(
  defaultSidebarUi({ initialTab: boot.initialTab, initialStep: boot.initialStep ?? null }),
);
if (boot.initialTab && boot.initialTab !== 'home') {
  ui.tab = boot.initialTab;
}
if (boot.initialStep) {
  ui.openStep = boot.initialStep;
}
if (!ui.toolCollapsed || typeof ui.toolCollapsed !== 'object') {
  ui.toolCollapsed = {};
}

const store = createStore(sidebarReducer, initialSidebarState(ui));

let lastUi = store.get().ui;
store.subscribe(() => {
  const nextUi = store.get().ui;
  if (nextUi !== lastUi) {
    lastUi = nextUi;
    sessionBridge.saveUiState(nextUi);
  }
});

sessionBridge.onMessage((event) => {
  store.dispatch({ type: 'host', event });
});

const bootData: SidebarBootData = {
  initialTab: boot.initialTab,
  initialStep: boot.initialStep,
  tools: boot.tools || [],
  toolCategories: boot.toolCategories?.length ? boot.toolCategories : DEFAULT_TOOL_CATEGORIES,
};

const app = document.getElementById('app');
if (app) {
  render(<SidebarApp store={store} bridge={sessionBridge} boot={bootData} />, app);
}

sessionBridge.post({ command: 'session.ready' });