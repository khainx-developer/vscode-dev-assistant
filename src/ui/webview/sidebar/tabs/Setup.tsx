import type { ComponentType } from 'preact';
import type { SetupStepId } from '../../../../services/session/setupStatus';
import { useBridge } from '../../runtime/BridgeContext';
import { AppVersion } from '../../components/AppVersion';
import { Icon } from '../../components/Icon';
import { readAppVersion } from '../../runtime/appVersion';
import { ProgressBar } from '../../components/ProgressBar';
import { SkeletonList } from '../../components/Skeleton';
import { AiStep } from '../setup/AiStep';
import { GithubStep } from '../setup/GithubStep';
import { JiraStep } from '../setup/JiraStep';
import { MonitoringStep } from '../setup/MonitoringStep';
import { defaultOpenStep, effectiveOpenStep, workingHoursDaySet } from '../selectors';
import type { SidebarState, SidebarUiAction } from '../state';

const STATE_LABELS: Record<string, string> = {
  done: 'Done',
  todo: 'To do',
  attention: 'Needs attention',
  optional: 'Optional',
  checking: 'Checking…',
};

const WEEKDAY_OPTIONS = [
  { id: 'mon', label: 'Mon' },
  { id: 'tue', label: 'Tue' },
  { id: 'wed', label: 'Wed' },
  { id: 'thu', label: 'Thu' },
  { id: 'fri', label: 'Fri' },
  { id: 'sat', label: 'Sat' },
  { id: 'sun', label: 'Sun' },
] as const;

export const STEP_BODIES: Record<SetupStepId, ComponentType<{ state: SidebarState; dispatchUi: (action: SidebarUiAction) => void }>> = {
  github: ({ state }) => <GithubStep state={state} />,
  monitoring: ({ state, dispatchUi }) => <MonitoringStep state={state} dispatchUi={dispatchUi} />,
  jira: ({ state, dispatchUi }) => <JiraStep state={state} dispatchUi={dispatchUi} />,
  ai: ({ state }) => <AiStep state={state} />,
};

export interface SetupTabProps {
  state: SidebarState;
  dispatchUi: (action: SidebarUiAction) => void;
}

export function SetupTab({ state, dispatchUi }: SetupTabProps) {
  const bridge = useBridge();
  const status = state.host.status;
  if (!status) {
    return <SkeletonList />;
  }
  const { steps, completed, required } = status.setup;
  const openStep = effectiveOpenStep(state, steps);

  const postWorkingHours = (patch: Record<string, unknown>) => {
    bridge.post({ command: 'settings.setWorkingHours', ...patch });
  };

  const hours = status.workingHours || { enabled: false, days: ['mon', 'tue', 'wed', 'thu', 'fri'], start: '09:00', end: '18:00' };
  const daySet = workingHoursDaySet(state);

  return (
    <div class="setup">
      <div class="progress-head">
        <strong>{completed === required ? 'You’re all set' : `${completed} of ${required} steps done`}</strong>
        <ProgressBar value={completed} max={required} label="Setup progress" />
      </div>
      <ol class="steps">
        {steps.map((step, index) => {
          const open = openStep === step.id;
          const Body = STEP_BODIES[step.id];
          return (
            <li key={step.id} class={`step ${step.state}${open ? ' open' : ''}`}>
              <button
                type="button"
                class="step-head"
                aria-expanded={open ? 'true' : 'false'}
                onClick={() => dispatchUi({ kind: 'toggleStep', step: step.id, defaultStep: defaultOpenStep(steps) })}
              >
                <span class="step-marker">
                  {step.state === 'done' ? (
                    <Icon name="check" size="sm" />
                  ) : step.state === 'attention' ? (
                    <Icon name="alert" size="sm" />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </span>
                <span class="step-text">
                  <span class="step-title">{step.title}</span>
                  <span class="step-detail">{step.detail}</span>
                </span>
                <span class="step-state">{STATE_LABELS[step.state] || ''}</span>
              </button>
              {open ? (
                <div class="step-body">
                  <Body state={state} dispatchUi={dispatchUi} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div class="prefs">
        <h3>Preferences</h3>
        {status.monitoringManuallyEnabled === false ? (
          <>
            <button type="button" onClick={() => bridge.post({ command: 'settings.setMonitoring', enabled: true })}>
              <Icon name="refresh" size="sm" />
              Wake — resume monitoring
            </button>
            <p class="field-help">Monitoring is asleep. GitHub and Jira are not connecting. Your sign-in is kept.</p>
          </>
        ) : (
          <>
            <button type="button" class="secondary" onClick={() => bridge.post({ command: 'settings.setMonitoring', enabled: false })}>
              <Icon name="stop" size="sm" />
              Sleep — turn off monitoring
            </button>
            <p class="field-help">Stops refreshing and connecting until you wake it. Useful at night.</p>
          </>
        )}
        <label class="checkbox">
          <input
            type="checkbox"
            id="notifications"
            checked={status.notificationsEnabled}
            onChange={(event) => bridge.post({ command: 'settings.setNotifications', enabled: (event.currentTarget as HTMLInputElement).checked })}
          />
          {' '}
          Notify me when something new needs my attention
        </label>
        <div class="working-hours">
          <label class="checkbox">
            <input
              type="checkbox"
              id="workingHoursEnabled"
              checked={hours.enabled}
              onChange={(event) => postWorkingHours({ enabled: (event.currentTarget as HTMLInputElement).checked })}
            />
            {' '}
            Auto-pause outside working hours
          </label>
          <p class="field-help">Pauses monitoring outside the window below. Does not change Sleep / Wake.</p>
          {hours.enabled ? (
            <div class="working-hours-fields">
              <span class="field-label">Active days</span>
              <div class="day-chips" role="group" aria-label="Working days">
                {WEEKDAY_OPTIONS.map((day) => (
                  <label key={day.id} class="day-chip">
                    <input
                      type="checkbox"
                      class="wh-day"
                      value={day.id}
                      checked={daySet.has(day.id)}
                      onChange={(event) => {
                        const input = event.currentTarget as HTMLInputElement;
                        const days = [...document.querySelectorAll<HTMLInputElement>('.wh-day:checked')].map((el) => el.value);
                        if (days.length === 0) {
                          input.checked = true;
                          return;
                        }
                        postWorkingHours({ days });
                      }}
                    />
                    <span>{day.label}</span>
                  </label>
                ))}
              </div>
              <div class="time-row">
                <label class="time-field">
                  <span class="field-label">Start</span>
                  <input
                    type="time"
                    id="workingHoursStart"
                    value={hours.start}
                    onChange={() => {
                      const start = (document.getElementById('workingHoursStart') as HTMLInputElement)?.value || hours.start;
                      const end = (document.getElementById('workingHoursEnd') as HTMLInputElement)?.value || hours.end;
                      postWorkingHours({ start, end });
                    }}
                  />
                </label>
                <label class="time-field">
                  <span class="field-label">End</span>
                  <input
                    type="time"
                    id="workingHoursEnd"
                    value={hours.end}
                    onChange={() => {
                      const start = (document.getElementById('workingHoursStart') as HTMLInputElement)?.value || hours.start;
                      const end = (document.getElementById('workingHoursEnd') as HTMLInputElement)?.value || hours.end;
                      postWorkingHours({ start, end });
                    }}
                  />
                </label>
              </div>
            </div>
          ) : null}
        </div>
        <button type="button" class="link" onClick={() => bridge.post({ command: 'nav.openSettings' })}>
          All DevMate Kit settings
        </button>
      </div>
      <AppVersion version={readAppVersion()} />
    </div>
  );
}