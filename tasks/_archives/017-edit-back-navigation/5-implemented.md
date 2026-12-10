# Implementation

Browser Back now returns from the edit form to the proxy list, and Forward reopens the same edit form. Opening **Edit** pushes a history entry with the route data; `popstate` restores the form from that state or reloads the list for the base entry. The URL stays unchanged.

**Back to proxies** and cancel call `history.back()` when the current entry is an edit, so the pushed entry is consumed. The list retry and create-form behavior are unchanged; only edit pushes history.

Files changed: `src/public/ui.js`, `test/browser.mjs`.

Verification:

- `npm test` passed 9/9 (no server-side change).
- `node --check src/public/ui.js` and `node --check test/browser.mjs` passed.
- Browser test adds history-state, Back, and Forward assertions.
- Browser test could not run: `PW_TEST_CONNECT_WS_ENDPOINT` (`ws://playwright:3000`) still fails DNS with `EAI_AGAIN`. No local Chromium installed, so the navigation flow was not executed in a real browser.
