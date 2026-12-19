# DevMate Kit

[![ci](https://github.com/khainx-developer/vscode-dev-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/khainx-developer/vscode-dev-assistant/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Your daily work radar and developer tools.** DevMate Kit shows the GitHub pull requests and Jira tickets that need *your* attention — right inside VS Code — and can analyze each one — what is going on, what to do, with links and copy-ready prompts — or write a standup update, using the AI models your editor already has.

> Open the dashboard. See what needs you — and what to do next.

## Why

Knowing what to work on usually means checking GitHub for reviews you owe, Jira for ticket status and due dates, and notifications for comments on both. Each switch costs focus, and the one review a teammate is blocked on is easy to miss.

DevMate Kit pulls those signals into one **Attention Inbox**, sorted by priority, so you can act without leaving the editor.

## Features

### Attention Inbox

Everything that needs you, highest priority first:

| Priority | What lands here |
|---|---|
| **Urgent** (red) | Failing checks, changes requested, merge conflicts, overdue tickets, PRs or tickets stale for 3+ days |
| **New activity** (blue) | Comments on your PRs or tickets you haven't opened yet |
| **Waiting on you** (orange) | Reviews requested from you, teammates' PRs waiting for review, tickets in Review or due today/tomorrow, in-progress tickets with no open PR, comments on your PRs or tickets awaiting your reply, assigned tickets blocked by another open issue |

Jira tickets are grouped with the pull requests that reference them (ticket key in the PR **title** or **branch name**), so a ticket and its PR show up as one item. Every item has one-click **Open PR**, **Open in Jira** and **Open comment** actions, expandable details (comments, subtasks, linked PR), and **Snooze** (1 hour, later today, or tomorrow morning) for things you can't act on yet.

### Daily Tasks dashboard

The full dashboard opens on the Attention Inbox. Stat tiles — *Needs attention*, *My PRs*, *Team PRs*, *My Jira* — switch the main list, and everything else stays one click away. If GitHub or Jira can't be reached, a banner says so and the rest of the dashboard keeps working.

### Always in view

- **Status bar** — `🔔 3` shows how many items need you; click to open the dashboard.
- **Activity bar badge** on the DevMate Kit icon.
- **Notifications** when a background refresh finds something new. Several new items are batched into one message, and VS Code's Do Not Disturb mode silences them.
- **Pause monitoring** — turn off at night or when you are away. DevMate stops refreshing and connecting to GitHub/Jira; your sign-in is kept. Resume from Setup, the dashboard banner, or the Command Palette.

### AI assistant (optional)

AI is **off until you turn it on and choose a model**. DevMate never picks a default model for you, and nothing is sent to a model before then. To enable it:

1. **Setup → AI assistant**, turn on a backend: **Editor language models** (GitHub Copilot, etc.) or **Cursor Agent CLI**.
2. **Choose a model** from the list (or run **DevMate Kit: Select AI Model**). For Cursor Agent CLI, install the CLI and run `agent login` first.
3. Click **Analyze** on a card. Automatic analysis is **off by default**; to have DevMate analyze important items after each refresh, turn on `devMateKit.ai.analysis.auto` yourself (it sends item summaries to your model without a click).

Analysis is read-only: DevMate never writes to GitHub or Jira and never sends the PR diff.

DevMate can use either:

- **Editor language models** through the VS Code Language Model API — GitHub Copilot, Claude when Copilot or another installed provider offers it, or any other registered model.
- **Cursor Agent CLI** (`agent` / `cursor-agent` on your PATH) in ask/print-only mode — a real subprocess backend, not a fake editor model. Useful when the host exposes no `vscode.lm` models (including Cursor IDE and VS Code without Copilot). Install the CLI, run `agent login` (or set `CURSOR_API_KEY` in the environment). DevMate never stores Anthropic or other vendor API keys.

- **Generate Standup Summary** — Yesterday / Today / Blockers in Markdown, ready to copy.
- **Analyze** on any inbox card — runs analysis for that card only (situation, actions, findings, drafts, **Copy prompt**, **Open** links). Card analysis detail stays hidden until you click **Analyze**; then **Show analysis** / **Hide analysis** toggle the panel. **Re-analyze** forces a fresh run. When AI is on and auto-analysis is enabled, important items are analyzed after a refresh (capped) to feed the Inbox **Next actions** list without opening card detail. Actions show progress/done from engine state, and you can mark them done by hand.

Only titles, keys, statuses, reasons, dates, short comment excerpts and (when available) failed-check log excerpts are sent to the model. Access tokens, OAuth secrets and raw API payloads are never included, and excerpts are scanned for anything that looks like a credential.

If editor models are empty, Setup can **suggest** Cursor Agent CLI; it never switches provider automatically.

### Tools tab

Quick transforms from the **Tools** tab (grouped as Code / API), the Command Palette, or the editor right-click menu under **DevMate Kit** (they work on every selection, or the current line):

- Base64 encode / decode, URL encode / decode
- JWT Decoder (decode only — never verifies the signature)
- Hash — SHA-256, SHA-1, MD5, SHA-512 (text exactly as typed, including trailing newline; panel uses `\n`, so Windows `\r\n` differs from the file; MD5/SHA-1 for checksums only)
- Format JSON, escape text as a JSON string
- JSON ↔ YAML — convert between JSON and YAML (comments dropped; multi-document YAML → JSON array)
- Insert UUID, insert current Unix timestamp, convert a Unix timestamp to an ISO date
- Date / Timestamp Converter — Unix ↔ date with UTC, local, and named IANA time zones (DST-aware)

For case transforms (UPPERCASE, lowercase, camelCase, snake_case, kebab-case), use VS Code's built-in **Transform to …** commands.

## Getting started

1. Open **DevMate Kit** from the activity bar.
2. **Setup → Sign in to GitHub.** DevMate uses your VS Code GitHub account.
3. **Add repositories** (`owner/repo`) and, optionally, **teammates** by GitHub username.
4. *Optional:* **Connect Jira** — enter your site URL, approve access in the browser, type your name exactly as it appears in the Assignee field, and add a JQL query (DevMate suggests one).
5. *Optional:* turn on **AI**: in **Setup → AI assistant** choose a backend, then **choose a model**. AI features stay off until a model is selected.

There's also a guided walkthrough: **Help → Welcome → Get started with DevMate Kit**.

## Commands

| Command | What it does |
|---|---|
| DevMate Kit: Open Daily Tasks Dashboard | Opens the full dashboard |
| DevMate Kit: Refresh Attention Inbox | Refreshes GitHub and Jira now |
| DevMate Kit: Open Setup | Opens the setup checklist |
| DevMate Kit: Generate Standup Summary | Yesterday / Today / Blockers in a new editor |
| DevMate Kit: Select AI Model | Pick from the models this editor offers |
| DevMate Kit: Sign in to GitHub | Signs in with your VS Code GitHub account |

## Settings

| Setting | Default | Description |
|---|---|---|
| `devMateKit.github.monitoredRepos` | `[]` | Repositories to watch, as `owner/repo` |
| `devMateKit.github.monitoredAuthors` | `[]` | Teammates' GitHub usernames (Team PRs) |
| `devMateKit.jira.siteUrl` | `""` | Your Jira Cloud site, set by Setup |
| `devMateKit.jira.currentUser` | `""` | Your Jira display name, exactly as shown in Assignee |
| `devMateKit.jira.teamMembers` | `[]` | Teammates' Jira display names |
| `devMateKit.jira.savedQueries` | `[]` | JQL queries that choose which tickets to fetch |
| `devMateKit.jira.noPrStatuses` | `["In Progress"]` | Statuses that count as in-progress for the no-open-PR inbox flag (case-insensitive) |
| `devMateKit.jira.noPrDays` | `3` | Days without Jira activity before flagging an in-progress ticket with no open PR |
| `devMateKit.attention.ignoreShortReplies` | `false` | When true, a latest non-bot comment under about 15 characters does not count as awaiting your reply |
| `devMateKit.ai.provider` | `none` | `vscodeLm` (editor LM API), `cursorCli` (Cursor Agent CLI ask/print), or `none` |
| `devMateKit.ai.model` | `""` | **Required for any AI feature.** Model id chosen in Setup; no default is used. For `cursorCli` maps to `--model` |
| `devMateKit.ai.analysis.auto` | `false` | Auto-analyze important items after refresh (up to the per-refresh cap; skips snoozed and unchanged hashes) |
| `devMateKit.ai.analysis.maxAutoPerRefresh` | `3` | Cap on automatic analyses per refresh; on-demand Analyze is never capped |
| `devMateKit.ai.analysis.includeCiLogs` | `true` | At Analyze time, fetch failed-job logs when the GitHub actions toolset is available; otherwise degrade to check name, summary and link |
| `devMateKit.monitoring.enabled` | `true` | Keep watching GitHub and Jira; turn off to pause all monitoring network activity |
| `devMateKit.notifications.enabled` | `true` | Notify when new items need attention |
| `devMateKit.refresh.background` | `true` | Refresh every 10 minutes even when no DevMate view is open |
| `devMateKit.statusBar.enabled` | `true` | Show the attention count in the status bar |

## Privacy

- GitHub access uses VS Code's built-in GitHub authentication; Jira access uses Atlassian's OAuth through their official MCP server. Tokens are kept in VS Code's secret storage.
- DevMate only reads data. It never comments, approves, merges or changes Jira tickets on your behalf.
- AI requests go only to the backend you chose (`vscode.lm` or Cursor Agent CLI ask/print), with the curated summary described above.

## Roadmap

- **Inline quick actions** (approve, comment, merge, change Jira status) — planned once they can be offered with explicit confirmation through the existing GitHub and Atlassian integrations.
- Automatic detection of your Jira display name.

## Installing

Install **DevMate Kit** from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=khainx-developer.devmate-kit).

## Contributing

Bug reports and feature requests go in [GitHub issues](https://github.com/khainx-developer/vscode-dev-assistant/issues) (templates are provided). Pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) has the steps, project layout and publishing; [CLAUDE.md](CLAUDE.md) has the rules for AI assistants and contributors. Report security problems as described in [SECURITY.md](SECURITY.md). Participation follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE).
