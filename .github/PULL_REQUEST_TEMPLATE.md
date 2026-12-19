## What and why

<!-- One or two sentences. Link the issue, for example "Closes #123". -->

## Checklist

- [ ] `npm run compile`, `npm run lint` and the tests pass (`npx tsc -p ./ && npm test`, plus `npm run test:webview` for webview changes)
- [ ] New logic has a sibling `*.test.ts` (or `*.dom.test.tsx` for webview components)
- [ ] No code comments added; names and structure carry the meaning
- [ ] Auth files untouched (OAuth flow, token keys, MCP server ids and headers), or the change is discussed in an issue
- [ ] Anything that sends item data to a model stays behind the AI settings gate
- [ ] User-visible change has a `CHANGELOG.md` entry
- [ ] No real names, tokens, URLs or ticket contents in the diff
- [ ] If AI helped write this, I said which tool above and I have read and run the change
