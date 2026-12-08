---
name: add-webview-message
description: Add a new host↔webview message (command from a webview or state pushed to it) in DevMate Kit. Use when a webview needs a new button/action or new data from the extension host.
---

# Add a webview message

1. Define the type in `src/shared/messages.ts` (extend the existing union; keep payloads JSON-serialisable).
2. Handle it host-side: `DashboardSession.handleCommand` in `src/app/dashboardSession.ts`, or
   `AiCoordinator.handleCommand` in `src/app/aiCoordinator.ts` for AI actions. Navigation-only
   commands go through `src/ui/webview/router.ts`.
3. Post it from the webview: `post({ command: "…", … })` in the relevant `main.tsx` (or via `useBridge()` in a component)
   (`ui/webview/{dashboard,sidebar,tool}/`). Render results from pushed state; no HTML from the host.
4. Never reach MCP adapters from the webview; go through the session/controllers.
5. Add a test in `dashboardSession.test.ts` / `aiCoordinator.test.ts`.
6. Run `npm run compile && npm run lint && npx tsc -p ./ && npm test`.
