---
name: add-text-tool
description: Add a new text utility (e.g. encode/decode/format/hash) to DevMate Kit as a command, context-menu entry and Tools-tab tool. Use when asked for a new developer text tool.
---

# Add a text utility

1. Put the pure transform in `src/services/textTools/<name>.ts` (no `vscode` import) with a
   `<name>.test.ts` covering valid, invalid and empty input.
2. Add or extend a command file in `src/ui/commands/`, export its `DevUtilityCommand` entries, and
   register them in `src/ui/commands/index.ts`.
3. Declare the command in `package.json` → `contributes.commands` (and `menus` if it belongs in the
   editor context menu).
4. For the Tools tab add a `ToolDefinition` to `src/services/toolRegistry.ts`, using an icon id that
   exists in `src/ui/webview/shared/icons.ts` (add the icon there if needed).
5. Mention it in `README.md` tools list and add a `CHANGELOG.md` entry.
6. Run compile, lint and tests.
