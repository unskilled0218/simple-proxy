# plan — 017-edit-back-navigation

## scope

Make the browser Back button return from the edit form to the proxy list, and Forward reopen the same edit form, without leaving the dashboard URL. Uses the History API (`pushState` / `popstate`), per the goal suggestion.

Decisions taken from `1-goal.md`:

- "Go back one page" means browser history; the **Back to proxies** button already covers in-app navigation.
- Scope is the **edit form only**. The goal command is `/edit` and the goal body only ever mentions the edit form, so the create form keeps its current behavior (its **Back to proxies** button reloads the list; the browser Back button behaves as before). If create should get the same treatment, say so before implementation.

## Current behavior

- `src/public/ui.js`: `show(id)` toggles the `home`/`create`/`ready` sections. `openForm(route)` fills the form and calls `show('create')`; `editing` holds the route name. `$('back').onclick = load` — every "back" refetches the list. No History API use anywhere.
- `openForm` gets the full route object (name, ip, port, corsOrigin, embed, locations), which is plain JSON-safe data.
- `test/browser.mjs` drives the dashboard with a mocked `/api/proxies`; no history assertions exist yet.

## Implementation Plan

1. **Push a history entry when opening edit** — `src/public/ui.js`:
   - In `openForm(route)`, after setting up the form: if `route` was passed (edit case), `history.pushState({ view:'edit', route }, '', location.href)` before `show('create')`. Keeping the current URL means no routing/CSP/hash changes.
   - The create path (`openForm()` with no route) pushes nothing.

2. **Handle Back and Forward** — `src/public/ui.js`:
   - Add `window.addEventListener('popstate', event => { ... })`:
     - If `event.state?.view === 'edit'`: reopen that form without pushing — restore `editing = event.state.route.name`, fill the fields (refactor the fill logic of `openForm` into a helper used by both paths), and `show('create')`.
     - Otherwise (Back to the list entry, including from the `ready` page shown after saving): `load()`, matching what **Back to proxies** does today.
   - On Forward, the route data comes from the history state, so no extra API call is needed.

3. **Back to proxies button** — `src/public/ui.js`:
   - Replace `$('back').onclick = load` with: if `history.state?.view === 'edit'`, call `history.back()` (popstate then runs `load()`); otherwise call `load()` directly. This keeps the history stack clean — the pushed edit entry is consumed instead of lingering.
   - `#cancel` shares the same handler today; keep that (same behavior is correct for both buttons).

4. **Tests** — `test/browser.mjs` (dashboard flow, after opening the edit form for a saved proxy):
   - Click **Edit photos.example.test** → assert `history.state?.view === 'edit'` and `history.length` grew.
   - `page.goBack()` → the home list is visible (a list row or the loading state appears) and the URL is unchanged.
   - `page.goForward()` → the edit form is visible again with the saved values (`#port` = `8080`, as already asserted today for a fresh open).
   - Keep the existing fresh-open assertions to prove direct clicks still work.
   - Confirm nothing regresses when history has no state: `page.goto(...)` + `reload()` paths already in the test.

5. **Docs**: no user-facing docs change — this is invisible browser navigation behavior; `docs/deployment.md` doesn't describe dashboard navigation details. (Internal UX change, no workflow instructions needed.)

6. **Verify**: run `npm test` (browser tests via the Playwright endpoint). No version bump in planning; the release process handles it at release time.

## Out of scope

- History entries for the create form (unless the user asks for both forms).
- URL/hash-based routing; the dashboard URL stays as-is.
- Any change to the `ready` screen shown after saving.
