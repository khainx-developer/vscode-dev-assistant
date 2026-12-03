---
name: release
description: Prepare a DevMate Kit release - version bump, changelog, checks, .vsix build. Use when asked to cut, prepare or publish a new version. Never publishes without explicit confirmation.
disable-model-invocation: true
---

# Release DevMate Kit

1. Ensure `main` is clean and up to date; review `git log` since the last tag/CHANGELOG entry.
2. Decide the semver bump (feature → minor, fix → patch) and update `version` in `package.json`
   (and `package-lock.json` via `npm install --package-lock-only`).
3. Add a `CHANGELOG.md` entry for the new version summarising user-visible changes; update `README.md`
   if features/settings changed.
4. Run `npm run compile`, `npm run lint`, `npx tsc -p ./ && npm test`.
5. `npm run package` → `devmate-kit-<version>.vsix` (gitignored). Walk the manual smoke test in `CONTRIBUTING.md`.
6. Commit as `Release <version>.` — then STOP and ask the user before `npx vsce publish` or pushing;
   publishing to the Marketplace is outward-facing and not reversible.
