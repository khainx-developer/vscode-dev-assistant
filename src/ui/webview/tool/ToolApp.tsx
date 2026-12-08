import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../components/Icon';
import { createBridge } from '../runtime/bridge';
import type { ToolBootData, ToolCommand, ToolEvent } from './toolMessages';

const bridge = createBridge<ToolCommand, ToolEvent>();

export function ToolApp() {
  const tool = bridge.readBootData<ToolBootData>() as ToolBootData;
  const actions = tool.actions ?? [];
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    return bridge.onMessage((message) => {
      if (message.command === 'result') {
        setOutput(message.output);
        setError('');
      } else if (message.command === 'error') {
        setError(message.message);
      }
    });
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, [tool.needsInput]);

  const runAction = (actionId: string) => {
    setError('');
    bridge.post({ command: 'run', action: actionId, input: tool.needsInput ? input : '' });
  };

  const onInputKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      const first = actions[0];
      if (first) {
        runAction(first.id);
      }
    }
  };

  return (
    <>
      <header class="tool-header">
        <span class="tool-icon">
          <Icon name={tool.icon} size="lg" />
        </span>
        <div>
          <h1>{tool.title}</h1>
          <p class="muted">{tool.description}</p>
        </div>
      </header>
      {tool.needsInput ? (
        <>
          <label class="field-label" for="input">
            Input
          </label>
          <textarea
            id="input"
            ref={inputRef}
            rows={8}
            placeholder={tool.inputPlaceholder ?? ''}
            value={input}
            onInput={(event) => setInput((event.currentTarget as HTMLTextAreaElement).value)}
            onKeyDown={onInputKeyDown}
          />
        </>
      ) : null}
      <div class="actions">
        {actions.map((action, index) => (
          <button
            key={action.id}
            type="button"
            class={index === 0 ? undefined : 'secondary'}
            onClick={() => runAction(action.id)}
          >
            {action.label}
          </button>
        ))}
      </div>
      <p class="field-error" id="error" role="alert">
        {error}
      </p>
      <div class="output-head">
        <label class="field-label" for="output">
          Output
        </label>
        <button type="button" class="ghost" onClick={() => bridge.post({ command: 'copy', text: output })}>
          <Icon name="copy" size="sm" />
          Copy
        </button>
      </div>
      <textarea id="output" rows={8} readOnly value={output} />
    </>
  );
}