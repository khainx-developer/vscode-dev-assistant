---
name: add-attention-reason
description: Add a new reason an item appears in the DevMate attention inbox (e.g. a new Jira or PR signal). Use when a new "needs your attention" condition is requested.
---

# Add an attention reason

1. Add the value to `AttentionReason` in `src/services/attention/attentionInboxBuilder.ts` and
   implement the detection (keep it pure; inputs come from the GitHub/Jira view controllers).
2. Add its label in `src/services/attention/reasonLabels.ts` — webviews and AI prompts both read it there.
3. Decide priority/ordering and whether it should trigger a native notification
   (`notificationPlanner.ts`) or be affected by snooze/working hours.
4. Extend tests: `attentionInboxBuilder.test.ts` (+ `notificationPlanner.test.ts` if relevant).
5. Check the card renderers in `ui/webview/shared/` display it correctly in light and dark themes.
6. CHANGELOG entry; run compile, lint, tests.
