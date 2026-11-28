# Goal

- [Command](#command)
- [Goal](#goal-1)

## Command

Fix Simple Proxy’s forwarding headers so upstream applications see their public HTTPS URL. For HTTPS requests and WebSocket upgrades, preserve the matched route’s public `Host` and set `X-Forwarded-Proto: https`, overriding any client-supplied scheme.

Verify with the Gitea route: visiting `https://git.l.an/` should no longer trigger the site URL mismatch warning, and HTTPS clone links should use `https://git.l.an/`. Gitea’s public URL is already configured in TrueNAS; `http://192.168.0.16:30008/` remains the internal upstream and the direct TrueNAS app-button URL.

## Goal

Forward the public HTTPS origin to the matched upstream for both HTTP requests and WebSocket handshakes.
