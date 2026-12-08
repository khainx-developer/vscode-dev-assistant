import { Icon } from '../../components/Icon';
import { useBridge } from '../../runtime/BridgeContext';
import { toolGroups } from '../selectors';
import type { SidebarBootData, SidebarTool } from '../boot';
import type { SidebarState } from '../state';
import type { SidebarUiAction } from '../state';

export interface ToolsTabProps {
  state: SidebarState;
  tools: SidebarTool[];
  categories: SidebarBootData['toolCategories'];
  dispatchUi: (action: SidebarUiAction) => void;
}

export function ToolsTab({ state, tools, categories, dispatchUi }: ToolsTabProps) {
  const bridge = useBridge();
  const query = state.ui.toolQuery.trim().toLowerCase();
  const searching = !!query;
  const groups = toolGroups(tools, categories || [], query);

  return (
    <div class="tools">
      <div class="search">
        <Icon name="search" size="sm" />
        <input
          type="text"
          id="toolQuery"
          placeholder="Filter tools"
          aria-label="Filter tools"
          value={state.ui.toolQuery}
          onInput={(event) => dispatchUi({ kind: 'toolQuery', value: (event.currentTarget as HTMLInputElement).value })}
        />
      </div>
      <div class="tool-groups">
        {groups.length ? groups.map((group) => {
          const collapsed = searching ? false : !!state.ui.toolCollapsed[group.id];
          return (
            <section key={group.id} class={`tool-group${collapsed ? ' collapsed' : ''}`}>
              <button
                type="button"
                class="tool-group-head"
                aria-expanded={collapsed ? 'false' : 'true'}
                onClick={() => dispatchUi({ kind: 'toggleToolGroup', groupId: group.id })}
              >
                <span class="tool-group-chevron">
                  <Icon name={collapsed ? 'chevronRight' : 'chevronDown'} size="sm" />
                </span>
                <span class="tool-group-label">{group.label}</span>
                <span class="tool-group-count muted small">{group.tools.length}</span>
              </button>
              {collapsed ? null : (
                <div class="tool-list">
                  {group.tools.map((tool) => (
                    <ToolRow key={tool.id} tool={tool} onOpen={() => bridge.post({ command: 'nav.openTool', toolId: tool.id })} />
                  ))}
                </div>
              )}
            </section>
          );
        }) : (
          <p class="muted small">No tools match.</p>
        )}
      </div>
      <p class="muted small footnote">
        Tip: select text in the editor and right-click →
        {' '}
        <strong>DevMate Kit</strong>
        {' '}
        to transform it in place.
      </p>
    </div>
  );
}

function ToolRow({ tool, onOpen }: { tool: SidebarTool; onOpen: () => void }) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onOpen();
    }
  };
  return (
    <div class="tool" role="button" tabIndex={0} title={`Open ${tool.title}`} onClick={onOpen} onKeyDown={onKeyDown}>
      <span class="tool-icon">
        <Icon name={tool.icon} />
      </span>
      <span class="tool-body">
        <span class="tool-title">{tool.title}</span>
        <span class="tool-desc">{tool.description}</span>
      </span>
    </div>
  );
}