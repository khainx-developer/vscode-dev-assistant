import { useEffect, useState } from 'preact/hooks';
import { useBridge } from '../../runtime/BridgeContext';
import { Field } from '../../components/Field';
import { FieldError } from '../../components/FieldError';
import { Icon } from '../../components/Icon';
import { githubSignedIn } from '../selectors';
import type { SidebarState } from '../state';
import { isPending, submitOnEnter } from '../helpers';

export interface MonitoringStepProps {
  state: SidebarState;
  dispatchUi: (action: import('../state').SidebarUiAction) => void;
}

export function MonitoringStep({ state, dispatchUi }: MonitoringStepProps) {
  const bridge = useBridge();
  if (!githubSignedIn(state)) {
    return <p class="field-help">Sign in to GitHub first.</p>;
  }
  const github = state.host.github;
  const repos = github?.monitoredRepos || [];
  const authors = github?.monitoredAuthors || [];
  const addingRepo = isPending(github, 'github.addRepo');
  const addingAuthor = isPending(github, 'github.addAuthor');
  const repoReset = state.transient.formReset.ghRepo ?? 0;
  const authorReset = state.transient.formReset.ghAuthor ?? 0;
  const [repoValue, setRepoValue] = useState('');
  const [authorValue, setAuthorValue] = useState('');

  useEffect(() => {
    setRepoValue('');
  }, [repoReset]);

  useEffect(() => {
    setAuthorValue('');
  }, [authorReset]);

  const addRepo = () => {
    const fromDom = (document.getElementById('ghRepo') as HTMLInputElement | null)?.value ?? '';
    const repo = (fromDom || repoValue).trim();
    if (!repo) return;
    dispatchUi({ kind: 'clearError', field: 'repo' });
    bridge.post({ command: 'github.addRepo', value: repo });
  };

  const addAuthor = () => {
    const fromDom = (document.getElementById('ghAuthor') as HTMLInputElement | null)?.value ?? '';
    const username = (fromDom || authorValue).trim();
    if (!username) return;
    dispatchUi({ kind: 'clearError', field: 'author' });
    bridge.post({ command: 'github.addAuthor', value: username });
  };

  return (
    <>
      <Field label="Repositories" htmlFor="ghRepo">
        <div class="field-row">
          <input
            key={`ghRepo-${repoReset}`}
            type="text"
            id="ghRepo"
            placeholder="owner/repo"
            autocomplete="off"
            value={repoValue}
            onInput={(event) => setRepoValue((event.currentTarget as HTMLInputElement).value)}
            onKeyDown={submitOnEnter(addRepo)}
          />
          <button type="button" class="secondary" disabled={addingRepo} onClick={addRepo}>
            {addingRepo ? 'Adding…' : 'Add'}
          </button>
        </div>
      </Field>
      <FieldError message={state.transient.errors.repo} />
      {repos.length ? (
        <ul class="entries">
          {repos.map((entry) => {
            const label = `${entry.owner}/${entry.repo}`;
            const invalid = entry.status === 'invalid';
            return (
              <li key={label} class={`entry${invalid ? ' invalid' : ''}`} title={invalid ? entry.invalidReason : undefined}>
                {invalid ? <Icon name="alert" size="sm" /> : null}
                <span>{label}</span>
                <button
                  type="button"
                  class="ghost icon-only"
                  aria-label={`Remove ${label}`}
                  onClick={() => bridge.post({ command: 'github.removeRepo', owner: entry.owner, repo: entry.repo })}
                >
                  <Icon name="close" size="sm" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <Field label="Teammates (GitHub usernames)" htmlFor="ghAuthor">
        <div class="field-row">
          <input
            key={`ghAuthor-${authorReset}`}
            type="text"
            id="ghAuthor"
            placeholder="octocat"
            autocomplete="off"
            value={authorValue}
            onInput={(event) => setAuthorValue((event.currentTarget as HTMLInputElement).value)}
            onKeyDown={submitOnEnter(addAuthor)}
          />
          <button type="button" class="secondary" disabled={addingAuthor} onClick={addAuthor}>
            {addingAuthor ? 'Adding…' : 'Add'}
          </button>
        </div>
      </Field>
      <FieldError message={state.transient.errors.author} />
      {authors.length ? (
        <ul class="entries">
          {authors.map((entry) => {
            const label = entry.username;
            const invalid = entry.status === 'invalid';
            return (
              <li key={label} class={`entry${invalid ? ' invalid' : ''}`} title={invalid ? entry.invalidReason : undefined}>
                {invalid ? <Icon name="alert" size="sm" /> : null}
                <span>{label}</span>
                <button
                  type="button"
                  class="ghost icon-only"
                  aria-label={`Remove ${label}`}
                  onClick={() => bridge.post({ command: 'github.removeAuthor', username: entry.username })}
                >
                  <Icon name="close" size="sm" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <p class="field-help">Your own PRs in these repositories appear under My PRs; your teammates’ appear under Team PRs and in the inbox when they need you.</p>
    </>
  );
}