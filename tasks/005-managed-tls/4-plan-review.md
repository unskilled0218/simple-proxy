# Plan review

**Mode:** Health Dashboard. **Scope:** Task 005 plan. **Composite:** 100/100 rounded (PR 100, architecture 100, debt 100, tests 99).

```mermaid
graph LR
  Server --> Certificates --> OpenSSL
```

**Suggestion · T1 · Make the expiry fixtures explicit.** Symptom: the plan lists expiry without distinguishing CA and leaf expiry. Source: *xUnit Test Patterns* — Obscure Test. Consequence: a test with both expired cannot establish which check prevented reuse. Remedy: use a short-lived fixture CA with a longer-lived leaf for CA expiry, and check leaf expiry independently while the CA remains valid. Include a mismatched hostname in the rotation window.

The plan addresses both warnings and keeps the change in the existing certificate module. No design decision is pending.
