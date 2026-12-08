import { useEffect, useState } from 'preact/hooks';
import { useBridge } from '../../runtime/BridgeContext';
import { Field } from '../../components/Field';
import { FieldError } from '../../components/FieldError';
import { Icon } from '../../components/Icon';
import { jiraConnected } from '../selectors';
import type { SidebarState } from '../state';
import type { SidebarUiAction } from '../state';
import { isPending, operationFeedback, submitOnEnter } from '../helpers';

const PRESET_JQL = {
  label: 'My open tickets',
  jql: 'assignee = currentUser() AND resolution = Unresolved ORDER BY updated DESC',
};

export interface JiraStepProps {
  state: SidebarState;
  dispatchUi: (action: SidebarUiAction) => void;
}

export function JiraStep({ state, dispatchUi }: JiraStepProps) {
  const bridge = useBridge();
  const jira = state.host.jira;
  const status = state.host.status;
  const editingQuery = state.transient.editingQuery;
  const jqlReset = state.transient.formReset.jqlLabel ?? 0;

  const [siteValue, setSiteValue] = useState('');
  const [userValue, setUserValue] = useState(jira?.currentUser || '');
  const [teamValue, setTeamValue] = useState('');
  const [labelValue, setLabelValue] = useState('');
  const [jqlValue, setJqlValue] = useState('');
  const [connectHint, setConnectHint] = useState('');
  const [jqlHint, setJqlHint] = useState('');

  useEffect(() => {
    setSiteValue('');
  }, [state.transient.formReset.jiraSite]);

  useEffect(() => {
    setUserValue(jira?.currentUser || '');
  }, [jira?.currentUser, state.transient.formReset.jiraUser]);

  useEffect(() => {
    setTeamValue('');
  }, [state.transient.formReset.jiraTeam]);

  useEffect(() => {
    const queries = jira?.savedQueries || [];
    const editing = editingQuery ? queries.find((query) => query.label === editingQuery) : null;
    setLabelValue(editing ? editing.label : '');
    setJqlValue(editing ? editing.jql : '');
  }, [editingQuery, jqlReset, jira?.savedQueries]);

  if (!jiraConnected(state)) {
    const connecting = status?.jira?.kind === 'connecting';
    const connect = () => {
      const site = siteValue.trim();
      if (!site) {
        setConnectHint('Enter your Jira site URL, for example https://your-company.atlassian.net.');
        return;
      }
      setConnectHint('');
      bridge.post({
        command: 'jira.saveConnection',
        siteUrl: /^https?:\/\//i.test(site) ? site : `https://${site}`,
      });
    };
    return (
      <>
        <Field label="Jira site URL" htmlFor="jiraSite">
          <input
            key={`jiraSite-${state.transient.formReset.jiraSite ?? 0}`}
            type="url"
            id="jiraSite"
            placeholder="https://your-company.atlassian.net"
            value={siteValue}
            onInput={(event) => setSiteValue((event.currentTarget as HTMLInputElement).value)}
            onKeyDown={submitOnEnter(connect)}
          />
        </Field>
        <FieldError message={connectHint || state.transient.errors.jiraSite} />
        <div class="step-actions">
          <button type="button" disabled={connecting} onClick={connect}>
            {connecting ? 'Waiting for Atlassian…' : 'Connect Jira'}
          </button>
        </div>
        <p class="field-help">Opens Atlassian in your browser so you can approve access. Tokens are kept in VS Code’s secret storage.</p>
      </>
    );
  }

  const queries = jira?.savedQueries || [];
  const team = jira?.teamMembers || [];
  const saving = isPending(jira, editingQuery ? 'jira.updateQuery' : 'jira.addQuery');
  let host = '';
  try {
    host = jira?.siteUrl ? new URL(jira.siteUrl).host : '';
  } catch {
    host = jira?.siteUrl || '';
  }
  const disconnecting = isPending(jira, 'jira.disconnect');
  const reconnecting = isPending(jira, 'jira.reconnect') || status?.jira?.kind === 'connecting';

  const saveQuery = () => {
    const label = labelValue.trim();
    const jql = jqlValue.trim();
    if (!label || !jql) {
      setJqlHint(!label ? 'Give the query a short label.' : 'Enter a JQL query.');
      return;
    }
    setJqlHint('');
    if (editingQuery) {
      bridge.post({ command: 'jira.updateQuery', originalLabel: editingQuery, label, jql });
    } else {
      bridge.post({ command: 'jira.addQuery', label, jql });
    }
  };

  return (
    <>
      <div class="connected-row">
        <span class="state-dot ok" />
        <span>
          Connected to
          {' '}
          <strong>{host}</strong>
        </span>
      </div>
      <div class="step-actions">
        <button type="button" class="ghost" disabled={reconnecting} onClick={() => bridge.post({ command: 'jira.reconnect' })}>
          {reconnecting ? 'Waiting for browser…' : 'Reconnect'}
        </button>
        <button type="button" class="ghost" disabled={disconnecting || reconnecting} onClick={() => bridge.post({ command: 'jira.disconnect' })}>
          {disconnecting ? 'Disconnecting…' : 'Disconnect'}
        </button>
      </div>
      {operationFeedback(jira, 'jira.reconnect', 'Reconnected.')}

      <Field label="Your name in Jira" htmlFor="jiraUser">
        <div class="field-row">
          <input
            key={`jiraUser-${state.transient.formReset.jiraUser ?? 0}`}
            type="text"
            id="jiraUser"
            placeholder="e.g. Jane Doe"
            value={userValue}
            onInput={(event) => setUserValue((event.currentTarget as HTMLInputElement).value)}
            onKeyDown={submitOnEnter(() => bridge.post({ command: 'jira.setCurrentUser', displayName: userValue.trim() }))}
          />
          <button
            type="button"
            class="secondary"
            disabled={isPending(jira, 'jira.setCurrentUser')}
            onClick={() => bridge.post({ command: 'jira.setCurrentUser', displayName: userValue.trim() })}
          >
            Save
          </button>
        </div>
      </Field>
      {state.transient.errors.jiraUser
        ? <FieldError message={state.transient.errors.jiraUser} />
        : operationFeedback(jira, 'jira.setCurrentUser', 'Saved.')}
      <p class="field-help">
        Type it exactly as it appears in the
        {' '}
        <strong>Assignee</strong>
        {' '}
        field on your tickets.
      </p>

      <Field label="Teammates in Jira (optional)" htmlFor="jiraTeam">
        <div class="field-row">
          <input
            key={`jiraTeam-${state.transient.formReset.jiraTeam ?? 0}`}
            type="text"
            id="jiraTeam"
            placeholder="e.g. Alex Smith"
            value={teamValue}
            onInput={(event) => setTeamValue((event.currentTarget as HTMLInputElement).value)}
            onKeyDown={submitOnEnter(() => {
              const name = teamValue.trim();
              if (!name) return;
              bridge.post({ command: 'jira.addTeamMember', displayName: name });
            })}
          />
          <button
            type="button"
            class="secondary"
            disabled={isPending(jira, 'jira.addTeamMember')}
            onClick={() => {
              const name = teamValue.trim();
              if (!name) return;
              bridge.post({ command: 'jira.addTeamMember', displayName: name });
            }}
          >
            Add
          </button>
        </div>
      </Field>
      <FieldError message={state.transient.errors.jiraTeam} />
      {team.length ? (
        <ul class="entries">
          {team.map((name) => (
            <li key={name} class="entry">
              <span>{name}</span>
              <button
                type="button"
                class="ghost icon-only"
                aria-label={`Remove ${name}`}
                onClick={() => bridge.post({ command: 'jira.removeTeamMember', displayName: name })}
              >
                <Icon name="close" size="sm" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <span class="field-label">Which tickets to fetch (JQL)</span>
      {queries.length ? (
        <ul class="queries">
          {queries.map((query) => (
            <li key={query.label} class="query">
              <div class="row">
                <strong>{query.label}</strong>
                <span class="spacer" />
                <button
                  type="button"
                  class="ghost icon-only"
                  aria-label={`Edit ${query.label}`}
                  title="Edit"
                  onClick={() => dispatchUi({ kind: 'editQuery', label: query.label })}
                >
                  <Icon name="edit" size="sm" />
                </button>
                <button
                  type="button"
                  class="ghost icon-only"
                  aria-label={`Remove ${query.label}`}
                  title="Remove"
                  onClick={() => bridge.post({ command: 'jira.removeQuery', label: query.label })}
                >
                  <Icon name="trash" size="sm" />
                </button>
              </div>
              <div class="mono small muted query-jql">{query.jql}</div>
            </li>
          ))}
        </ul>
      ) : (
        <p class="field-help">
          No queries yet.
          {' '}
          <button
            type="button"
            class="link"
            onClick={() => {
              setLabelValue(PRESET_JQL.label);
              setJqlValue(PRESET_JQL.jql);
              document.getElementById('jqlText')?.focus();
            }}
          >
            Use “
            {PRESET_JQL.label}
            ”
          </button>
        </p>
      )}
      <div class="query-form">
        <input
          key={`jqlLabel-${jqlReset}`}
          type="text"
          id="jqlLabel"
          placeholder="Label, e.g. My open tickets"
          aria-label="Query label"
          value={labelValue}
          onInput={(event) => setLabelValue((event.currentTarget as HTMLInputElement).value)}
        />
        <textarea
          key={`jqlText-${jqlReset}`}
          id="jqlText"
          rows={2}
          placeholder={PRESET_JQL.jql}
          aria-label="JQL"
          value={jqlValue}
          onInput={(event) => setJqlValue((event.currentTarget as HTMLTextAreaElement).value)}
        />
        <FieldError message={jqlHint || state.transient.errors.jql} />
        <div class="step-actions">
          <button type="button" class="secondary" disabled={saving} onClick={saveQuery}>
            {saving ? 'Saving…' : editingQuery ? 'Update query' : 'Add query'}
          </button>
          {editingQuery ? (
            <button type="button" class="ghost" onClick={() => dispatchUi({ kind: 'cancelEdit' })}>
              Cancel
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}