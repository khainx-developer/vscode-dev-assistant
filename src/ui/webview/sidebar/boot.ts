import type { SetupStepId } from '../../../services/session/setupStatus';
import type { ToolCategory, ToolDefinition } from '../../../shared/toolTypes';
import type { SidebarTab } from './state';

export type SidebarTool = Pick<
  ToolDefinition,
  'id' | 'title' | 'description' | 'icon' | 'category' | 'tags' | 'needsInput' | 'inputPlaceholder' | 'actions'
>;

export interface SidebarBootData {
  initialTab?: SidebarTab;
  initialStep?: SetupStepId;
  tools?: SidebarTool[];
  toolCategories?: { id: ToolCategory | string; label: string }[];
}

export const DEFAULT_TOOL_CATEGORIES: { id: ToolCategory; label: string }[] = [
  { id: 'code', label: 'Code' },
  { id: 'api', label: 'API' },
  { id: 'debug', label: 'Debug' },
];