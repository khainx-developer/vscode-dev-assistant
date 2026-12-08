import type { RefObject } from 'preact';
import { Icon } from '../../components/Icon';
import { Empty } from '../../components/Empty';
import { SkeletonList } from '../../components/Skeleton';
import { AttentionItem } from '../../items/AttentionItem';
import { plural, clockTime } from '../../shared/time';
import { aiOn, isMine } from '../selectors';
import type { DashboardState } from '../state';
import { NextActions } from './NextActions';
import { SnoozedGroup } from './SnoozedGroup';

export interface AttentionSectionProps {
  state: DashboardState;
  now: number;
  snoozeMenuRef: RefObject<HTMLSpanElement | null>;
  flashToken?: number;
  onMineOnly: (value: boolean) => void;
  onToggleSnoozedGroup: () => void;
  onToggleNextActionsGroup: () => void;
  onNextActionsShowAll: () => void;
  onNextActionsShowLess: () => void;
  onScrollToItem: (key: string) => void;
  onUnsnooze: (key: string) => void;
  onToggleSnoozeMenu: (key: string) => void;
  onSnooze: (key: string, option: string) => void;
  onToggleDetail: (key: string) => void;
  onToggleAnalysisDetail: (key: string) => void;
  onRunAnalysis: (key: string, force?: boolean) => void;
  onToggleDone: (key: string, actionKey: string, done: boolean) => void;
  onCopyPrompt: (key: string, index: number) => void;
  onCopyDraft: (key: string, index: number) => void;
  onOpenLink: (url: string) => void;
  onOpenPr: (repoKey: string, number: number, url: string) => void;
  onOpenComment: (repoKey: string, number: number, url: string) => void;
  onOpenJira: (url: string) => void;
}

export function AttentionSection(props: AttentionSectionProps) {
  const { state, now, snoozeMenuRef, flashToken } = props;
  const items = state.host.inbox?.items;
  const visible = items ? (state.ui.mineOnly ? items.filter((item) => isMine(state, item)) : items) : null;

  let list;
  if (!items) {
    list = <SkeletonList />;
  } else if (visible!.length === 0) {
    list = items.length > 0
      ? (
        <Empty
          icon="user"
          title="Nothing of yours needs attention."
          text={`${plural(items.length, 'item')} for your team ${items.length === 1 ? 'is' : 'are'} hidden by “Mine only”.`}
        />
      )
      : (
        <Empty
          icon="checkCircle"
          title="You’re clear — nothing needs your attention right now."
          text={state.host.status?.lastRefreshAt ? `Last checked at ${clockTime(state.host.status.lastRefreshAt)}.` : ''}
        />
      );
  } else {
    list = (
      <div class="list">
        {visible!.map((item) => (
          <AttentionItem
            key={item.key}
            item={item}
            ctx={{ githubState: state.host.github, jiraState: state.host.jira }}
            expanded={state.ui.expanded}
            menuKey={state.transient.menuKey}
            snoozable
            aiEnabled={aiOn(state)}
            analysis={state.transient.analysisByKey}
            analysisUnlocked={state.ui.analysisUnlocked}
            analysisDetailOpen={state.ui.analysisDetailOpen}
            now={now}
            flashToken={state.transient.flash?.key === item.key ? flashToken : undefined}
            snoozeMenuRef={state.transient.menuKey === item.key.split('|')[0] ? snoozeMenuRef : undefined}
            onToggleSnoozeMenu={props.onToggleSnoozeMenu}
            onSnooze={props.onSnooze}
            onToggleDetail={props.onToggleDetail}
            onToggleAnalysisDetail={props.onToggleAnalysisDetail}
            onRunAnalysis={props.onRunAnalysis}
            onToggleDone={props.onToggleDone}
            onCopyPrompt={props.onCopyPrompt}
            onCopyDraft={props.onCopyDraft}
            onOpenLink={props.onOpenLink}
            onOpenPr={props.onOpenPr}
            onOpenComment={props.onOpenComment}
            onOpenJira={props.onOpenJira}
          />
        ))}
      </div>
    );
  }

  const count = visible ? visible.length : 0;

  return (
    <section class="hero" aria-labelledby="inbox-title">
      <NextActions
        state={state}
        visibleItems={visible}
        onToggleGroup={props.onToggleNextActionsGroup}
        onShowAll={props.onNextActionsShowAll}
        onShowLess={props.onNextActionsShowLess}
        onScrollToItem={props.onScrollToItem}
        onToggleDone={props.onToggleDone}
        onCopyPrompt={props.onCopyPrompt}
        onOpenLink={props.onOpenLink}
      />
      <div class="section-head">
        <h2 id="inbox-title">
          <Icon name="bell" />
          Attention Inbox
          {' '}
          <span class="count">{count}</span>
        </h2>
        <span class="spacer" />
        <label class="checkbox">
          <input
            type="checkbox"
            id="mineOnly"
            checked={state.ui.mineOnly}
            onChange={(event) => props.onMineOnly((event.currentTarget as HTMLInputElement).checked)}
          />
          {' '}
          Mine only
        </label>
      </div>
      {list}
      <SnoozedGroup
        state={state}
        now={now}
        onToggleGroup={props.onToggleSnoozedGroup}
        onUnsnooze={props.onUnsnooze}
      />
    </section>
  );
}