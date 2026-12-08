# DevMate Kit (VS Code extension)

Daily-work radar in VS Code: GitHub PRs + Jira tickets merged into one attention inbox, optional AI
analysis/summaries, and pure text utilities. Package `devmate-kit`, TypeScript, bundled with esbuild.
Full layout and "adding things" recipes live in @CONTRIBUTING.md — read it before structural changes.

## Commands
- `npm run compile` — type-check (`tsc --noEmit`)
- `npm run lint` — eslint on `src`
- `npx tsc -p ./ && npm test` — unit tests (`*.test.ts`, run inside a VS Code test host)
- `npm run watch` — esbuild watch; `F5` launches the Extension Development Host
- `npm run package` — builds the `.vsix` (never commit `*.vsix`, `dist/`, `out/`)

Run compile + lint + tests before calling work done.

## Architecture (layers, top depends on bottom)
`ui/` (VS Code surfaces, webviews) → `app/` (composition, `DashboardSession`, `AiCoordinator`)
→ `services/` (pure domain logic) → `infrastructure/` (MCP, stores, AI clients). `shared/` holds
types and webview message contracts. Details: `.claude/rules/architecture.md`.

## Webviews (`src/ui/webview`)
- Preact + TSX; dual type-check via `npm run compile` (host `tsc` + `src/ui/webview/tsconfig.json`).
- DOM/component tests: `npm run test:webview` (`*.dom.test.tsx`, `scripts/testWebview.js`); `prebuild` runs compile then test:webview.
- Bundle budget: `npm run size:webview` (each of tool/dashboard/sidebar ≤ baseline gzip + 10 KB).
- Recipes, layout, and gates: @CONTRIBUTING.md (adding webview UI).

## Hard rules
- **Auth is protected code.** Do not alter OAuth/loopback flow, token storage keys, MCP server ids or
  headers (`.mcp.json`, `infrastructure/mcp/*`, `infrastructure/github/auth.ts`, `githubMcpAdapter.ts`,
  `infrastructure/jira/connectionStore.ts`, `atlassianMcpAdapter.ts`). Wrap, don't modify.
- `services/*` stays free of `vscode` imports.
- DevMate never stores Anthropic/OpenAI API keys and never picks an AI model by default.
- AI features are opt-in; anything that sends item data to a model must stay behind the settings gate.
- No inline `style` attributes in webviews (strict CSP); use `--vscode-*` tokens.
- **No code comments.** Do not write comments (`//`, `/* */`, JSDoc) in source files; make names and structure carry the meaning. Only `eslint-disable`/`@ts-*` directives are allowed, and only when unavoidable.

## Conventions
- Every new module gets a sibling `*.test.ts` when it has logic.
- Small PR-sized commits; messages are imperative sentences ending in a period, with `(#PR)` on merge.
- User-visible change → add a `CHANGELOG.md` entry; release → bump `package.json` version.

More detail is split into `.claude/rules/` (path-scoped) and `.claude/skills/` (workflows:
`add-webview-message`, `add-text-tool`, `add-attention-reason`, `release`).
