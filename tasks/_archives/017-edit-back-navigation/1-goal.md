# Goal

## Command

- /edit
  - to support go back one page

## Goal

Make the browser Back button return from the edit form to the proxy list. Opening **Edit** adds a history entry, and Back (or **Back to proxies**) returns to the list without leaving the dashboard. The browser Forward button can reopen the same edit form.

## Suggestions

- Assumed "go back one page" means browser history, since the form already has a **Back to proxies** button.
- Use `history.pushState` when opening the form and handle `popstate`, instead of adding a URL hash. This keeps the current dashboard URL.
- If only `/edit` should do this, the create form can stay unchanged; otherwise apply the same behavior to both.
