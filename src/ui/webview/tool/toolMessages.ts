import type { ToolDefinition } from '../../../shared/toolTypes';

export type ToolCommand =
  | { command: 'run'; action: string; input: string }
  | { command: 'copy'; text: string };

export type ToolEvent =
  | { command: 'result'; output: string }
  | { command: 'error'; message: string };

export type ToolBootData = Pick<
  ToolDefinition,
  'id' | 'title' | 'description' | 'icon' | 'needsInput' | 'inputPlaceholder' | 'actions'
>;