# Branch review

**Mode:** Health Dashboard. **Scope:** `main...e94a03c`. **Composite:** 99/100 rounded (PR 100, architecture 100, debt 95, tests 99).

```mermaid
graph LR
  Compose --> Init --> HostDirectories
  Compose --> Proxy --> HostDirectories
```

The standard Compose file meets the first-start and preservation goals. Explicit `nocopy` permits container creation before volume mounting. The init dependency gates startup, and the proxy does not receive the deployment-directory bind mount.

**Warning · R2 · A service-only user override can diverge from initialization.** Symptom: the initializer's command uses a YAML alias resolved before Compose merges override files. Source: *The Pragmatic Programmer* — duplicated knowledge. Consequence: overriding only `services.proxy.user` in a second file can produce directories owned by the base identity, blocking proxy startup. Remedy: use the documented `PROXY_USER` setting for both services; if maintaining a separate Compose override that changes the service field directly, override the initializer's argument as well.

**Suggestion · T5 · Retain the first-start smoke check.** Symptom: the actual Compose lifecycle was exercised manually but is absent from the committed test suite. Source: *The Art of Unit Testing* — test completeness. Consequence: later volume configuration changes could pass Node tests yet break startup from an empty deployment. Remedy: retain a disposable Compose first-start test in release verification.

Verification included an authenticated HTTPS response with custom IDs, untouched existing data, startup refusal for an invalid TLS path, four passing Node tests and six passing release checks. Live publication was outside the task.
