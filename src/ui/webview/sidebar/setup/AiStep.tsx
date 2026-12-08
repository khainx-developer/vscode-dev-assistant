import { useBridge } from '../../runtime/BridgeContext';
import { Icon } from '../../components/Icon';
import type { SidebarState } from '../state';

function aiModelLabel(model: { vendor: string }) {
  if (model.vendor === 'copilot') return 'GitHub Copilot';
  if (model.vendor === 'cursor-cli') return 'Cursor Agent CLI';
  return model.vendor;
}

export interface AiStepProps {
  state: SidebarState;
}

export function AiStep({ state }: AiStepProps) {
  const bridge = useBridge();
  const ai = state.host.ai;
  const provider = ai?.provider || 'none';
  let body = null;

  if (provider === 'none') {
    body = (
      <>
        <p class="field-help">AI is off. Turn on a backend and choose a model to enable Analyze, Next actions, and standup.</p>
        {ai?.suggestCursorCli ? (
          <div class="banner small">
            <Icon name="info" size="sm" />
            <div class="banner-body">
              This editor has no language models (or none are registered yet). You can use
              {' '}
              <strong>Cursor Agent CLI</strong>
              {' '}
              if
              {' '}
              <code>agent</code>
              {' '}
              is on your PATH.
              <div class="step-actions">
                <button type="button" class="secondary" onClick={() => bridge.post({ command: 'ai.setProvider', provider: 'cursorCli' })}>
                  Use Cursor Agent CLI
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </>
    );
  } else if (provider === 'vscodeLm') {
    if (ai && !ai.supported) {
      body = (
        <div class="banner small">
          <Icon name="info" size="sm" />
          <div class="banner-body">
            This editor doesn’t expose a language-model API.
            {ai.suggestCursorCli ? (
              <div class="step-actions">
                <button type="button" class="secondary" onClick={() => bridge.post({ command: 'ai.setProvider', provider: 'cursorCli' })}>
                  Use Cursor Agent CLI
                </button>
              </div>
            ) : null}
          </div>
        </div>
      );
    } else if (ai?.modelsLoading) {
      body = <p class="field-help">Looking for models in this editor…</p>;
    } else if (!ai?.models) {
      body = (
        <>
          <div class="step-actions">
            <button type="button" class="secondary" onClick={() => bridge.post({ command: 'ai.loadModels' })}>
              Choose a model…
            </button>
          </div>
          <p class="field-help">You must pick a model before Analyze or Next actions run. DevMate does not choose one for you.</p>
        </>
      );
    } else if (ai.models.length === 0) {
      body = (
        <div class="banner small">
          <Icon name="info" size="sm" />
          <div class="banner-body">
            No language models available in this editor. Install or sign in to GitHub Copilot Chat (or another LM provider), then
            {' '}
            <button type="button" class="link" onClick={() => bridge.post({ command: 'ai.loadModels' })}>
              check again
            </button>
            .
            {ai.suggestCursorCli ? (
              <div class="step-actions">
                <button type="button" class="secondary" onClick={() => bridge.post({ command: 'ai.setProvider', provider: 'cursorCli' })}>
                  Use Cursor Agent CLI
                </button>
              </div>
            ) : null}
          </div>
        </div>
      );
    } else {
      body = (
        <>
          <label class="field-label" for="aiModel">
            Model
          </label>
          <select
            id="aiModel"
            value={ai.selectedModelId || ''}
            onChange={(event) => bridge.post({ command: 'ai.setModel', modelId: (event.currentTarget as HTMLSelectElement).value })}
          >
            <option value="" disabled>
              Select a model…
            </option>
            {ai.models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name || model.id}
                {' '}
                ·
                {' '}
                {aiModelLabel(model)}
              </option>
            ))}
          </select>
          <p class="field-help">Required. Analyze and Next actions stay off until you choose a model.</p>
        </>
      );
    }
  } else if (provider === 'cursorCli') {
    if (!ai?.cliAvailable) {
      body = (
        <div class="banner small">
          <Icon name="alert" size="sm" />
          <div class="banner-body">
            Cursor Agent CLI (
            <code>agent</code>
            {' '}
            /
            {' '}
            <code>cursor-agent</code>
            ) was not found on PATH.
            <div class="step-actions">
              <button type="button" class="secondary" onClick={() => bridge.post({ command: 'ai.cliTerminal', action: 'install' })}>
                Open terminal to install
              </button>
              <button type="button" class="link" onClick={() => bridge.post({ command: 'ai.loadModels' })}>
                Check again
              </button>
            </div>
          </div>
        </div>
      );
    } else if (!ai?.cliAuthenticated) {
      body = (
        <div class="banner small">
          <Icon name="alert" size="sm" />
          <div class="banner-body">
            CLI found, but you’re not logged in. Run
            {' '}
            <code>agent login</code>
            {' '}
            or set
            {' '}
            <code>CURSOR_API_KEY</code>
            .
            <div class="step-actions">
              <button type="button" class="secondary" onClick={() => bridge.post({ command: 'ai.cliTerminal', action: 'login' })}>
                Open terminal to log in
              </button>
              <button type="button" class="link" onClick={() => bridge.post({ command: 'ai.loadModels' })}>
                Check again
              </button>
            </div>
          </div>
        </div>
      );
    } else if (ai?.modelsLoading) {
      body = <p class="field-help">Asking Cursor Agent CLI for models…</p>;
    } else if (!ai?.models) {
      body = (
        <>
          <div class="step-actions">
            <button type="button" class="secondary" onClick={() => bridge.post({ command: 'ai.loadModels' })}>
              Choose a model…
            </button>
          </div>
          <p class="field-help">
            You must pick a model (mapped to
            {' '}
            <code>--model</code>
            ). Runs are ask/print-only — no file writes or shell.
          </p>
        </>
      );
    } else {
      body = (
        <>
          <label class="field-label" for="aiModel">
            Model
          </label>
          <select
            id="aiModel"
            value={ai.selectedModelId || ''}
            onChange={(event) => bridge.post({ command: 'ai.setModel', modelId: (event.currentTarget as HTMLSelectElement).value })}
          >
            <option value="" disabled>
              Select a model…
            </option>
            {ai.models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name || model.id}
                {' '}
                ·
                {' '}
                {aiModelLabel(model)}
              </option>
            ))}
          </select>
          <p class="field-help">
            Required. Mapped to the CLI
            {' '}
            <code>--model</code>
            {' '}
            flag. DevMate always uses ask/print mode.
          </p>
        </>
      );
    }
  }

  const cursorHost = !!ai?.cursorHost;
  const recommended = provider === 'none'
    ? (cursorHost && ai?.defaultEnableProvider === 'cursorCli' ? 'cursorCli' : 'vscodeLm')
    : null;
  const help = cursorHost ? (
    <p class="field-help">
      Editor LM uses models from this host (e.g. GitHub Copilot). Cursor Agent CLI runs
      {' '}
      <code>agent -p --mode ask</code>
      {' '}
      on your machine. DevMate sends only titles, statuses and short comment excerpts — never tokens. No Anthropic API key is stored in DevMate.
    </p>
  ) : (
    <p class="field-help">Uses language models from this editor (e.g. GitHub Copilot). DevMate sends only titles, statuses and short comment excerpts — never tokens.</p>
  );

  return (
    <>
      <fieldset class="ai-provider">
        <legend class="field-label">AI backend</legend>
        <label class="checkbox">
          <input
            type="radio"
            name="aiProvider"
            value="none"
            checked={provider === 'none'}
            onChange={() => bridge.post({ command: 'ai.setProvider', provider: 'none' })}
          />
          {' '}
          Off
        </label>
        <label class="checkbox">
          <input
            type="radio"
            name="aiProvider"
            value="vscodeLm"
            checked={provider === 'vscodeLm'}
            onChange={() => bridge.post({ command: 'ai.setProvider', provider: 'vscodeLm' })}
          />
          {' '}
          Editor language models
          {recommended === 'vscodeLm' ? ' (recommended)' : ''}
        </label>
        {cursorHost ? (
          <label class="checkbox">
            <input
              type="radio"
              name="aiProvider"
              value="cursorCli"
              checked={provider === 'cursorCli'}
              onChange={() => bridge.post({ command: 'ai.setProvider', provider: 'cursorCli' })}
            />
            {' '}
            Cursor Agent CLI
            {recommended === 'cursorCli' ? ' (recommended)' : ''}
          </label>
        ) : null}
      </fieldset>
      {help}
      {body}
      <label class="checkbox">
        <input
          type="checkbox"
          id="analysisAuto"
          checked={!!ai?.analysisAuto}
          onChange={(event) => bridge.post({ command: 'ai.setAnalysisAuto', enabled: (event.currentTarget as HTMLInputElement).checked })}
        />
        {' '}
        Automatically analyze important items after refresh
      </label>
    </>
  );
}