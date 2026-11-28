# Brooks-Lint Health Dashboard

- [Scores](#scores)
- [Module dependency graph](#module-dependency-graph)
- [Findings](#findings)
- [Verification](#verification)
- [Recommendation](#recommendation)

**Mode:** Health Dashboard. **Scope:** Simple Proxy at `0f23e29`, including runtime, dashboard, deployment, release tooling and tests. **Composite: 96/100.** The main operational risk is a restart during the local CA rotation window.

## Scores

| Dimension | Score | Basis |
|---|---:|---|
| PR quality | N/A | Clean `main` matched `origin/main`; no change set. |
| Architecture | 100 | No project-module cycle or dependency inversion problem found in the scan. |
| Tech debt | 90 | Two warnings in managed TLS. |
| Test quality | 99 | One suggestion about browser scenario isolation. |

Balanced scoring: `(100 × 0.30 + 90 × 0.25 + 99 × 0.20) / 0.75`, rounded to the nearest integer.

## Module dependency graph

```mermaid
graph TD
  Compose --> Server[server.js]
  Server --> Admin[admin.js]
  Server --> Routes[routes.js]
  Server --> Certificates[certificates.js]
  Server --> httpxy
  Admin --> Routes
  Admin --> Assets[public assets]
  Routes --> Store[routes.json]
  Certificates --> OpenSSL
  Release[release.sh] --> Common[release-common.sh]
  Release --> Data[release-data.py]
  Release --> Build[Docker buildx]
```

## Findings

**Warning · R6 · A rotation warning prevents a valid TLS restart.** Symptom: `src/certificates.js:57–68` rejects a CA with 30 or fewer whole days remaining before reading the saved leaf. Source: *Domain-Driven Design* — distinguish validity from renewal policy. Consequence: the running server logs a warning and keeps serving, but restarting it in that window takes every route offline even if both certificates are still valid. Remedy: separate the rotation alert from startup eligibility. Test restart with a matching, unexpired leaf inside the alert window, and separately verify rejection after expiry.

**Warning · R4 · Relative data paths break first-time certificate issuance.** Symptom: `src/certificates.js:9,34–39,54` constructs the CA path relative to the process directory, then passes it to OpenSSL running in a different directory. Source: *A Philosophy of Software Design* — hidden dependencies. Consequence: with `DATA_DIR=./data` the CA is created, but leaf signing cannot find it and startup fails. The Compose default `/data` masks this. Remedy: resolve the store to an absolute path before creating either staging directory; test managed startup with a relative path.

**Suggestion · T1 · One browser journey gates unrelated assertions.** Symptom: `test/browser.mjs:8–37` orders list retry, field validation, save retry, duplicate rejection and navigation through mutable fixture flags and shared rows. Source: *xUnit Test Patterns* — Obscure Test. Consequence: a failed retry prevents the run from checking navigation or duplicate rejection, making it harder to tell which behaviors still work. Remedy: keep one create-and-open journey and give failure cases independent starting states.

## Verification

`npm test` passed all three Node integration tests. The suite also contains 132 Python test methods (91 publication scenarios, 35 helper tests mixing unit and process integration, five interface/tree checks and one version consistency check). One browser scenario runs at two widths against a simulated API; it is not a deployed end-to-end test. Python and browser suites were inspected but not run. Both TLS findings are based on control and path analysis, not observed test failures.

## Recommendation

Address the restart policy first because it affects every route even with the default deployment. Then normalize the data path and cover both cases in the managed-certificate tests. For a deeper follow-up, run `brooks-debt` on certificate lifecycle handling.
