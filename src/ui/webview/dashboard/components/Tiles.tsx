import type { DashboardState } from '../state';
import { tileDefinitions } from '../selectors';
export interface TilesProps {
  state: DashboardState;
  onView: (view: DashboardState['ui']['view']) => void;
}

export function Tiles({ state, onView }: TilesProps) {
  return (
    <div class="tiles" role="toolbar" aria-label="Filter the dashboard">
      {tileDefinitions(state).map((tile) => (
        <button
          key={tile.view}
          type="button"
          class={`tile${tile.tone ? ` ${tile.tone}` : ''}`}
          aria-pressed={state.ui.view === tile.view}
          onClick={() => onView(tile.view)}
        >
          <span class="tile-label">{tile.label}</span>
          <span class="tile-value">{tile.value}</span>
          <span class="tile-sub">{tile.sub}</span>
        </button>
      ))}
    </div>
  );
}