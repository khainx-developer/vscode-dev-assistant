---
paths:
  - "src/ui/webview/**"
  - "src/ui/panels/**"
  - "src/ui/views/**"
---

# Webview rules

- Markup is rendered client-side (`main.tsx`, Preact) from state pushed by the host; the host does not send HTML.
- All webviews use the HTML shell in `ui/webview/html.ts` with its strict CSP: no inline `<script>`,
  no inline `style=""` attributes, no remote resources.
- Style with `--vscode-*` variables via `shared/tokens.css` / `components.css`; check light and dark themes.
- Icons come from `shared/icons.ts` (`iconPath`) and `components/Icon.tsx`; reuse `items/*` renderers instead of copying card markup.
- Escape every dynamic string (PR titles, Jira summaries, AI output are untrusted). Use the DOM
  helpers in `shared/`; never build HTML by concatenating untrusted text.
- New host↔webview messages must be typed in `src/shared/messages.ts` (see skill `add-webview-message`).
- Webviews hold no secrets and never talk to MCP/network directly.
