import { Icon } from '../../components/Icon';
import type { DashboardState } from '../state';
import { SECTIONS } from '../sections';
import type { SectionBodyComponentProps } from '../sectionTypes';

export interface EverythingElseProps extends SectionBodyComponentProps {
  state: DashboardState;
  onToggleGroup: (group: string) => void;
}

export function EverythingElse({ state, onToggleGroup, ...bodyProps }: EverythingElseProps) {
  const keys = SECTIONS.map((section) => section.id).filter((key) => key !== state.ui.view);
  return (
    <section class="others" aria-label="Everything else">
      <h2 class="others-title">Everything else</h2>
      {keys.map((key) => {
        const section = SECTIONS.find((entry) => entry.id === key)!;
        const open = !!state.ui.open[key];
        const count = section.count(state);
        const Body = section.Body;
        return (
          <div key={key} class="group">
            <button type="button" class="group-head" aria-expanded={open} onClick={() => onToggleGroup(key)}>
              <Icon name={open ? 'chevronDown' : 'chevronRight'} />
              <Icon name={section.icon} />
              <span>{section.title}</span>
              {count !== null ? <span class="count">{count}</span> : null}
            </button>
            {open ? (
              <div class="group-body">
                <Body state={state} {...bodyProps} />
              </div>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}