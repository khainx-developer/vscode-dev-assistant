---
paths:
  - "src/**/*.test.ts"
---

# Testing rules

- Tests sit beside the code as `name.test.ts` and run through `@vscode/test-cli` (`npm test` after `tsc -p ./`).
- Pure modules (services, attention, textTools) must be tested without VS Code APIs or the network.
- Fake infrastructure with small in-memory stubs (see existing `*Store.test.ts`, `connectionService.test.ts`);
  no real GitHub/Jira/MCP calls and no real timers when a scheduler/clock can be injected.
- Cover edge cases the inbox cares about: empty input, partial failures, snoozed/read state, working-hours boundaries.
- Fixtures live next to the tests (e.g. `services/analysis/fixtures/`).
- When fixing a bug, add the failing test first.
