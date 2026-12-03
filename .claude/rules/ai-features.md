---
paths:
  - "src/services/ai/**"
  - "src/services/analysis/**"
  - "src/infrastructure/ai/**"
  - "src/app/aiCoordinator*.ts"
---

# AI feature rules

- AI is off by default (`devMateKit.ai.provider = none`) and requires an explicit `devMateKit.ai.model`.
  Never fall back to a default model, never silently enable auto-analysis.
- Prompts are built in pure functions (`prompts.ts`, `analysis/prompt.ts`) and covered by tests.
  Don't assert on LLM output in tests; test prompt/evidence construction and response validation.
- Model output is untrusted: parse and validate with `analysis/validator.ts` before it reaches state or UI.
- Don't fabricate PR diffs, check logs or Jira text — evidence must come from fetched data or be labelled missing.
- Respect cancellation (`CancellationToken`) and the per-refresh cap (`ai.analysis.maxAutoPerRefresh`).
- Keep the clipboard hand-off prompt (`ai.reviewPrompt`) portable across Copilot/Cursor chats.
- Never persist or log API keys; DevMate holds none.
