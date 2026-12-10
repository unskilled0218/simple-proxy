# Goal

## Command

- login ui modal to normal ui to support password manager

## Goal

Replace the browser's Basic-auth dialog with an in-page login form so password managers can detect, save, and fill the admin credentials. The form uses standard username and password fields, and successful login opens the dashboard. Admin pages, API routes, and certificate/key downloads stay protected.

## Suggestions

- Assumed "normal ui" means a login page inside the dashboard, replacing the `WWW-Authenticate` browser prompt.
- Use a form with `autocomplete="username"` and `autocomplete="current-password"`, and a labelled submit button, so password managers recognize it.
- Issue an HttpOnly, Secure, SameSite cookie after login instead of keeping Basic auth on every request. Keep the existing origin check for changes.
- Keep a clear logout action and redirect unauthenticated page requests to the login form.
