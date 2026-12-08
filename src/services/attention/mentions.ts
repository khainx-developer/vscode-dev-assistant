export interface MentionIdentities {
  githubLogin?: string | null;
  jiraAccountId?: string | null;
  jiraDisplayName?: string | null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mentionsGithubLogin(text: string, githubLogin: string): boolean {
  const login = githubLogin.trim();
  if (!login) return false;
  const pattern = new RegExp(`(?<![A-Za-z0-9_])@${escapeRegExp(login)}(?![A-Za-z0-9_])`, 'i');
  return pattern.test(text);
}

function mentionsJiraUser(
  text: string,
  jiraAccountId: string | null | undefined,
  jiraDisplayName: string | null | undefined,
): boolean {
  const accountId = jiraAccountId?.trim() ?? '';
  if (accountId && text.includes(accountId)) {
    return true;
  }

  const displayName = jiraDisplayName?.trim() ?? '';
  if (!displayName) return false;
  const pattern = new RegExp(
    `(?<![A-Za-z0-9_])@${escapeRegExp(displayName)}(?![A-Za-z0-9_])`,
    'i',
  );
  return pattern.test(text);
}

export function mentionsUser(text: string, identities: MentionIdentities): boolean {
  if (typeof text !== 'string' || !text) {
    return false;
  }
  if (identities.githubLogin && mentionsGithubLogin(text, identities.githubLogin)) {
    return true;
  }
  return mentionsJiraUser(text, identities.jiraAccountId, identities.jiraDisplayName);
}
