---
paths:
  - "src/**/*.ts"
---

# Layering rules

- `services/ai`, `services/analysis`, `services/session`, `services/attention`, `services/textTools`
  are pure: no `import ... from "vscode"`, no filesystem/network. Inject dependencies via interfaces.
- `infrastructure/ai/languageModelClient.ts` is the only caller of `vscode.lm`;
  `cursorCliClient.ts` is the only AI code that spawns a process. Do not add others.
- Webviews never call MCP adapters. They `post({ command })`; `src/ui/webview/router.ts` forwards to
  `DashboardSession.handleCommand` or `AiCoordinator.handleCommand`.
- One shared session (`dashboardSession.ts`) serves sidebar and dashboard. Don't create parallel
  GitHub/Jira state.
- Long-lived services are built once in `app/container.ts`; don't `new` them elsewhere.
- Persist per-user state through the existing `infrastructure/*Store` classes (`globalState`/secrets),
  with versioned/namespaced keys. Never rename an existing key without a migration.
- Types shared across host and webview go in `src/shared/`.
