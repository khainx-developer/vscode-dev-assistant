import type { McpToolError } from '../../shared/mcpTypes';
import type { JiraFailure } from '../../shared/jiraTypes';

const KNOWN_CATEGORIES: JiraFailure['category'][] = ['auth-expired', 'rate-limited', 'invalid-entry', 'network'];

export const JiraErrorClassifier = {
  classify(error: McpToolError): Omit<JiraFailure, 'queryLabel'> {
    if (typeof error?.category === 'string' && KNOWN_CATEGORIES.includes(error.category)) {
      return { category: error.category, detail: error.detail, resetAt: error.resetAt };
    }
    return { category: 'network', detail: (error as unknown as Error)?.message || 'Unknown error', resetAt: undefined };
  },
};
