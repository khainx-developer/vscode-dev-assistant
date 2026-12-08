import { render } from 'preact';
import { sessionBridge } from '../runtime/bridge';
import { createStore } from '../shared/store';
import { DashboardApp } from './DashboardApp';
import { dashboardReducer, defaultDashboardUi, initialDashboardState } from './state';
import './dashboard.css';

const ui = sessionBridge.loadUiState(defaultDashboardUi());
const store = createStore(dashboardReducer, initialDashboardState(ui));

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

const app = document.getElementById('app');
if (app) {
  render(<DashboardApp store={store} bridge={sessionBridge} />, app);
}

sessionBridge.post({ command: 'session.ready' });