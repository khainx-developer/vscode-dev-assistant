import { Icon } from '../../components/Icon';
import { Button } from '../../components/Button';
import type { DashboardState } from '../state';
import { SECTIONS } from '../sections';
import { AttentionSection, type AttentionSectionProps } from './AttentionSection';
import type { SectionBodyComponentProps } from '../sectionTypes';

export interface HeroSectionProps extends AttentionSectionProps, SectionBodyComponentProps {
  onView: (view: DashboardState['ui']['view']) => void;
}

export function HeroSection(props: HeroSectionProps) {
  const { state, onView } = props;
  if (state.ui.view === 'attention') {
    return <AttentionSection {...props} />;
  }
  const section = SECTIONS.find((entry) => entry.id === state.ui.view)!;
  const count = section.count(state);
  const Body = section.Body;
  return (
    <section class="hero">
      <div class="section-head">
        <h2>
          <Icon name={section.icon} />
          {section.title}
          {count !== null ? (
            <>
              {' '}
              <span class="count">{count}</span>
            </>
          ) : null}
        </h2>
        <span class="spacer" />
        <Button variant="link" onClick={() => onView('attention')}>Back to Attention Inbox</Button>
      </div>
      <Body {...props} />
    </section>
  );
}