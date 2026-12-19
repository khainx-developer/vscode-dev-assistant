# Contributing

Thanks for helping. The project is small, so a short issue before a large change saves time.

## Report a bug or ask for a feature

Open a [GitHub issue](https://github.com/khainx-developer/vscode-dev-assistant/issues) and pick a template. For a bug, give the DevMate Kit and VS Code versions, your OS, the steps and the output. Remove tokens, private repository names and ticket contents first. Security problems do not go in issues: see [SECURITY.md](SECURITY.md).

## Project layout

The code is organized by layer, so a reviewer can tell at a glance whether a change touches
presentation, orchestration, business logic, or an external integration:

```
src/
  extension.ts          activate(): registers commands, views, status bar, notifier
  app/                  composition + orchestration (may use vscode)
    container.ts        builds every long-lived service once per activation
    dashboardSession.ts the ONE shared GitHub + Jira + inbox session for sidebar and dashboard
    aiCoordinator.ts    runs AI use-cases: progress, cancellation, streaming, model picker
  ui/                   VS Code surfaces only
    panels/             DashboardPanel, ToolPanel (thin hosts for webview bundles)
    views/              SidebarProvider (thin host for the sidebar bundle)
    commands/           text-utility command handlers
    statusBar.ts        attention count in the status bar
    notifications.ts    native toasts for new attention items
    webview/
      html.ts           HTML shell + strict CSP for every webview
      router.ts         routes webview commands to navigation or the session
      shared/           store, time, markdown, icons (pure TS)
      runtime/          bridge, hooks, BridgeContext (DOM only)
      components/       reusable presentational JSX
      items/            card and row renderers (AttentionItem, CompactItem, …)
      testing/          jsdom test harness (Node only)
      dashboard/        Daily Tasks dashboard (main.tsx + dashboard.css)
      sidebar/          Home / Tools / Setup (main.tsx + sidebar.css)
      tool/             single text tool (main.tsx + tool.css)
  services/             business/domain logic
    attention/          inbox builder, comment attention, reason labels, snooze, notification planner
    github/ jira/       view controllers, attention engine, Jira↔PR link matcher
    session/            connection state machines, setup checklist status (pure)
    ai/                 prompt templates, context builders, use-cases (pure — no vscode import)
    textTools/          pure text transforms behind the Tools tab
  infrastructure/       adapters to external systems and persistence
    mcp/ github/ jira/  MCP connection + OAuth, GitHub/Atlassian adapters, config stores
    attention/          comment read state, snoozes + notification baseline (globalState)
    ai/                 languageModelClient.ts (the only vscode.lm caller),
                        cursorCliClient.ts (the only process-spawning AI adapter),
                        AI settings store
  shared/               types and message contracts (githubTypes, jiraTypes, messages, …)
```

Rules of thumb:

- `services/ai`, `services/session` and the attention modules are pure and unit-tested without a
  VS Code window. Keep `vscode` imports out of them.
- Webviews never talk to MCP adapters. They post commands (see `src/shared/messages.ts`); the
  session routes them to the controllers.
- Webview markup is rendered client-side from state pushed by the host. Use VS Code theme
  variables (`--vscode-*`) through the tokens in `ui/webview/shared/tokens.css`; don't add inline
  `style` attributes (the CSP blocks them).

### Authentication is protected code

GitHub and Jira auth go through `infrastructure/mcp/*`, `infrastructure/github/auth.ts`,
`githubMcpAdapter.ts`, `infrastructure/jira/connectionStore.ts`, `atlassianMcpAdapter.ts` and the
server ids in `.mcp.json`. Don't change the OAuth/loopback flow, token storage keys, server ids or
headers as part of UI or architecture work — wrap them instead. `dashboardSession.test.ts`
checks that the session still drives sign-in and Jira connect/disconnect through the same calls.

### Adding things

- **A text utility:** add (or extend) a file in `src/ui/commands/`, export its `DevUtilityCommand`
  entries, add it to `src/ui/commands/index.ts`, and declare the command in `package.json`
  (`contributes.commands`, and optionally the context menu). For the Tools tab, add a
  `ToolDefinition` to `src/services/toolRegistry.ts` with an icon id from
  `src/ui/webview/shared/icons.ts`.
- **A webview message:** add it to `src/shared/messages.ts`, handle it in
  `DashboardSession.handleCommand` (or `AiCoordinator.handleCommand`), and post it from the
  webview with `post({ command: … })`.
- **An attention reason:** add it to `AttentionReason` in `attentionInboxBuilder.ts` and give it
  a label in `services/attention/reasonLabels.ts` — the webviews and AI prompts both read it there.

## Development

```bash
npm install
npm run watch     # esbuild in watch mode (extension + webview bundles)
```

Press `F5` in VS Code to launch an Extension Development Host with the extension loaded.

Checks:

```bash
npm run compile   # type-check
npm run lint
npx tsc -p ./ && npm test   # unit tests run inside a VS Code test host
npm run test:webview        # jsdom component tests (*.dom.test.tsx)
npm run size:webview        # gzip size gate on dist/webview/*.js
```

### Adding webview UI

Webview bundles are Preact apps in `src/ui/webview/<bundle>/main.tsx`. Use `runtime/bridge.ts`
(`sessionBridge` or `createBridge`) for host messages, a reducer in `<bundle>/state.ts` for host
pushes, and presentational pieces under `components/` and `items/`. DOM tests live in
`*.dom.test.tsx` and run via `npm run test:webview` before every build.

## Building a .vsix

```bash
npm install
npm run package
```

This produces `devmate-kit-<version>.vsix` in the project root, installable via:

- VS Code UI: Extensions view → `...` menu → **Install from VSIX...**
- or CLI: `code --install-extension devmate-kit-<version>.vsix`

## Manual smoke test before a release

1. Fresh profile → sidebar Home shows the welcome state → Sign in to GitHub → add a repository → PRs appear.
2. Connect Jira → set your display name → add a JQL query → tickets appear and merge with PRs in the inbox.
3. Disconnect and reconnect Jira; reload the window and confirm GitHub and Jira stay connected.
4. Turn on AI in Setup → pick a model → **Ask AI: What should I do?** streams a plan.
5. **Generate Standup Summary** → copy the output.
6. Snooze an item → it moves to *Snoozed* → it returns after the snooze ends.
7. Go offline → refresh → the partial-failure banner appears and nothing crashes.
8. Check the sidebar and dashboard in a light and a dark theme.

## Publishing

```bash
npx vsce login khainx-developer   # one-time, needs an Azure DevOps PAT with Marketplace (Manage) scope
npm run package
npx vsce publish
```

Bump `version` in `package.json` before publishing a new release, and add an entry to `CHANGELOG.md`.

## Send a pull request

1. Branch from `main`. Keep the change small and on one topic.
2. Write or extend a test next to the code (`*.test.ts`, or `*.dom.test.tsx` for webview components).
3. Run `npm run compile`, `npm run lint`, `npx tsc -p ./ && npm test` and, for webview changes, `npm run test:webview` and `npm run size:webview`. Do not skip or delete a test to get green.
4. Add a `CHANGELOG.md` entry for any user-visible change.
5. Search your diff for real names, tokens, URLs and ticket contents. Examples and tests use placeholders only.
6. Open the PR and fill in the template. CI runs the same checks.

Commit messages are imperative sentences ending in a period, for example `Add snooze for Jira tickets.`

## Conventions

The full rules are in [CLAUDE.md](CLAUDE.md). The ones people trip on:

- Do not touch the protected auth files (see above) as part of other work.
- `services/*` stays free of `vscode` imports.
- No code comments in source files; make names and structure carry the meaning.
- AI features are opt-in and DevMate never stores model API keys or picks a model by default.
- No new dependencies unless a maintainer agreed to them in an issue.

## AI-assisted contributions

Using an AI tool to write code or text is fine. You remain responsible for every line you submit.

- Say in the PR description that AI helped, and which tool, in one line.
- Read, run and understand the change before you open the PR. Do not submit output you could not explain in review.
- The same rules in [CLAUDE.md](CLAUDE.md) apply to AI agents and to people.
- Do not paste tokens, private code or real project names into an AI tool or into the PR.

## Code of conduct

Participation is governed by the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

By contributing you agree that your work is released under the [MIT License](LICENSE).
