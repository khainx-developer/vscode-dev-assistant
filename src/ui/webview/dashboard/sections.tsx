import type { ComponentType } from 'preact';
import type { DashboardState } from './state';
import { sectionCount } from './selectors';
import { JiraBody, MyPrsBody, TeamPrsBody } from './components/SectionBodies';
import type { SectionBodyComponentProps } from './sectionTypes';

export type { SectionBodyComponentProps } from './sectionTypes';

export interface SectionDescriptor {
  id: 'myPrs' | 'teamPrs' | 'jira';
  title: string;
  icon: string;
  count(state: DashboardState): number | null;
  Body: ComponentType<SectionBodyComponentProps>;
}

export const SECTIONS: SectionDescriptor[] = [
  {
    id: 'myPrs',
    title: 'My pull requests',
    icon: 'pr',
    count: (state) => sectionCount(state, 'myPrs'),
    Body: MyPrsBody,
  },
  {
    id: 'teamPrs',
    title: 'Team pull requests',
    icon: 'users',
    count: (state) => sectionCount(state, 'teamPrs'),
    Body: TeamPrsBody,
  },
  {
    id: 'jira',
    title: 'Jira tickets',
    icon: 'ticket',
    count: (state) => sectionCount(state, 'jira'),
    Body: JiraBody,
  },
];