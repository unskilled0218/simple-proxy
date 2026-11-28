# Branch review

**Mode:** Health Dashboard. **Scope:** `main...1aa1ad3`. **Composite:** 100/100 (PR 100, architecture 100, debt 100, tests 100). No findings.

```mermaid
graph LR
  TLS --> RouteLookup --> ProxyOptions
  ProxyOptions --> HTTP
  ProxyOptions --> WebSocket
```

Both transports use the same proxy options after hostname matching. The change keeps the public host and replaces the incoming scheme. Integration tests observe the result at the upstream. The read-only Gitea check through a temporary instance confirmed the expected HTTPS clone URL. Check the warning in the production browser after deployment.
