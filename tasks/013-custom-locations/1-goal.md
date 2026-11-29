# Goal

- [Command](#command)
- [Goal](#goal-1)
- [Suggestions](#suggestions)

## Command

nginx proxy manager custom location

## Goal

Let admins configure custom locations in Simple Proxy, as in Nginx Proxy Manager. A path such as `/api` on an existing proxy hostname can forward to a different target IP and port. Unmatched paths keep using the hostname’s default target.

## Suggestions

Match `/api` and `/api/users` to the `/api` location, while leaving `/apix` on the default target.
