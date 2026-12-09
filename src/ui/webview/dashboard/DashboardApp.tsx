import { useEffect, useRef } from 'preact/hooks';
import type { SnoozeOption } from '../../../services/attention/snooze';
import type { SetupStepId } from '../../../services/session/setupStatus';
import type { Bridge } from '../runtime/bridge';
import { BridgeContext } from '../runtime/BridgeContext';
import { useDismiss } from '../runtime/useDismiss';
import { useNow } from '../runtime/useNow';
import { useStore } from '../runtime/useStore';
import type { HostEvent, WebviewCommand } from '../../../shared/messages';
import type { Store } from '../shared/store';
import { SkeletonList } from '../components/Skeleton';
import { Header } from './components/Header';
import { PausedBanner } from './components/PausedBanner';
import { FailureBanner } from './components/FailureBanner';
import { SetupCallouts } from './components/SetupCallouts';
import { Welcome } from './components/Welcome';
import { Tiles } from './components/Tiles';
import { HeroSection } from './components/HeroSection';
import { EverythingElse } from './components/EverythingElse';
import { AppVersion } from '../components/AppVersion';
import { readAppVersion } from '../runtime/appVersion';
import type { DashboardAction, DashboardState, DashboardUiAction } from './state';

export interface DashboardAppProps {
  store: Store<DashboardState, DashboardAction>;
  bridge: Bridge<WebviewCommand, HostEvent>;
}

export function DashboardApp({ store, bridge }: DashboardAppProps) {
  const state = useStore(store, (value) => value);
  const now = useNow();
  const snoozeMenuRef = useRef<HTMLSpanElement>(null);
  const previousView = useRef(state.ui.view);

  const dispatchUi = (action: DashboardUiAction) => {
    store.dispatch({ type: 'ui', action });
  };

  useDismiss(!!state.transient.menuKey, () => {
    const key = state.transient.menuKey;
    dispatchUi({ kind: 'snoozeMenu', key: null });
    if (key) {
      document.querySelector<HTMLElement>(`[data-snooze-toggle="${CSS.escape(key)}"]`)?.focus();
    }
  }, snoozeMenuRef);

  useEffect(() => {
    if (previousView.current !== state.ui.view) {
      previousView.current = state.ui.view;
      window.scrollTo({ top: 0 });
    }
  }, [state.ui.view]);

  const flashToken = state.transient.flash?.token;

  const sectionProps = {
    state,
    now,
    snoozeMenuRef,
    flashToken,
    onView: (view: DashboardState['ui']['view']) => dispatchUi({ kind: 'view', view }),
    onMineOnly: (value: boolean) => dispatchUi({ kind: 'mineOnly', value }),
    onToggleSnoozedGroup: () => dispatchUi({ kind: 'toggleGroup', group: 'snoozed' }),
    onToggleNextActionsGroup: () => dispatchUi({ kind: 'toggleGroup', group: 'nextActions' }),
    onNextActionsShowAll: () => dispatchUi({ kind: 'nextActionsShowAll', show: true }),
    onNextActionsShowLess: () => dispatchUi({ kind: 'nextActionsShowAll', show: false }),
    onScrollToItem: (key: string) => {
      dispatchUi({ kind: 'flashItem', key });
      const card = document.querySelector(`[data-item-key="${CSS.escape(key)}"]`);
      card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },
    onUnsnooze: (key: string) => bridge.post({ command: 'attention.unsnooze', key }),
    onToggleSnoozeMenu: (key: string) => {
      dispatchUi({ kind: 'snoozeMenu', key: state.transient.menuKey === key ? null : key });
    },
    onSnooze: (key: string, option: string) => {
      dispatchUi({ kind: 'snoozeMenu', key: null });
      bridge.post({ command: 'attention.snooze', key, option: option as SnoozeOption });
    },
    onToggleDetail: (key: string) => dispatchUi({ kind: 'toggleDetail', key }),
    onToggleAnalysisDetail: (key: string) => dispatchUi({ kind: 'toggleAnalysisDetail', key }),
    onRunAnalysis: (key: string, force?: boolean) => {
      dispatchUi({ kind: 'analysisRun', key, force });
      bridge.post({ command: 'analysis.run', key, force: force || undefined });
    },
    onToggleDone: (key: string, actionKey: string, done: boolean) => {
      dispatchUi({ kind: 'analysisToggleDone', key, actionKey, done });
      bridge.post(done ? { command: 'analysis.markDone', key, actionKey } : { command: 'analysis.unmarkDone', key, actionKey });
    },
    onCopyPrompt: (key: string, index: number) => {
      const entry = state.transient.analysisByKey[key];
      const text = entry && (entry.status === 'ready' || entry.status === 'stale')
        ? entry.analysis.actions[index]?.handoffPrompt
        : undefined;
      if (text) bridge.post({ command: 'analysis.copyText', text });
    },
    onCopyDraft: (key: string, index: number) => {
      const entry = state.transient.analysisByKey[key];
      const text = entry && (entry.status === 'ready' || entry.status === 'stale')
        ? entry.analysis.actions[index]?.draft
        : undefined;
      if (text) bridge.post({ command: 'analysis.copyText', text });
    },
    onOpenLink: (url: string) => bridge.post({ command: 'analysis.openLink', url }),
    onOpenPr: (repoKey: string, number: number, url: string) => bridge.post({ command: 'github.openPr', repoKey, number, url }),
    onOpenComment: (repoKey: string, number: number, url: string) => bridge.post({ command: 'github.openComment', repoKey, number, url }),
    onOpenJira: (url: string) => bridge.post({ command: 'jira.openTask', url }),
    onGithubSignIn: () => bridge.post({ command: 'github.signIn' }),
    onOpenSetup: (step?: string) => bridge.post({ command: 'nav.openSetup', step: step as SetupStepId | undefined }),
    onTeamFilter: (value: string) => dispatchUi({ kind: 'teamFilter', value }),
    onJiraFilter: (queryLabel: string, value: string) => dispatchUi({ kind: 'jiraFilter', queryLabel, value }),
    onToggleGroup: (group: string) => dispatchUi({ kind: 'toggleGroup', group }),
    onRefresh: () => bridge.post({ command: 'session.refreshAll' }),
    onResume: () => bridge.post({ command: 'settings.setMonitoring', enabled: true }),
    onStandup: () => bridge.post({ command: 'ai.standup' }),
  };

  const needsSetup = state.host.status?.dashboard.kind === 'needsSetup';
  const body = !state.host.status ? (
    <SkeletonList count={4} />
  ) : needsSetup ? (
    <Welcome state={state} onGithubSignIn={sectionProps.onGithubSignIn} onOpenSetup={() => sectionProps.onOpenSetup()} />
  ) : (
    <>
      <PausedBanner state={state} onResume={sectionProps.onResume} />
      <FailureBanner state={state} onRetry={sectionProps.onRefresh} />
      <SetupCallouts
        state={state}
        onGithubSignIn={sectionProps.onGithubSignIn}
        onOpenSetup={sectionProps.onOpenSetup}
      />
      <Tiles state={state} onView={sectionProps.onView} />
      <HeroSection {...sectionProps} />
      <EverythingElse {...sectionProps} />
    </>
  );

  return (
    <BridgeContext.Provider value={bridge}>
      <Header
        state={state}
        showAi={!needsSetup}
        onRefresh={sectionProps.onRefresh}
        onStandup={sectionProps.onStandup}
      />
      {body}
      <AppVersion version={readAppVersion()} />
    </BridgeContext.Provider>
  );
}