---
paths:
  - "src/infrastructure/mcp/**"
  - "src/infrastructure/github/auth*.ts"
  - "src/infrastructure/github/githubMcpAdapter*.ts"
  - "src/infrastructure/jira/connectionStore*.ts"
  - "src/infrastructure/jira/atlassianMcpAdapter*.ts"
  - ".mcp.json"
---

# Protected: authentication

You are editing sign-in code. Unless the user explicitly asked for an auth change:
- Keep the OAuth + loopback redirect flow, token/secret storage keys, MCP server ids and headers intact.
- Prefer wrapping or adding adapters over modifying these files.
- Keep `dashboardSession.test.ts` passing — it asserts sign-in and Jira connect/disconnect call paths.
- Never log tokens, auth codes or full redirect URLs; error mapping goes through `mcp/errorMapper.ts`.
- If a change is unavoidable, call it out clearly in the summary and add/adjust tests.
