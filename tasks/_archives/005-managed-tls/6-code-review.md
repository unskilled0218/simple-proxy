# Branch review

**Mode:** Health Dashboard. **Scope:** `main...8d5caf9` on `005-managed-tls`. **Composite:** 100/100 rounded (PR 100, architecture 100, debt 100, test quality 99).

```mermaid
graph LR
  Server --> Certificates --> OpenSSL
```

Both review warnings are addressed within the existing managed TLS module. Store resolution happens before staging. The CA rotation window permits reuse only after checking the CA lifetime, leaf signature, private key, domain and leaf lifetime. The supplied-certificate branch is unchanged. Release metadata matches the plan.

**Suggestion · T5 · Exercise a leaf with less than 30 days left on successful restart.** Symptom: the successful restart fixture pairs a 20-day CA with the original year-long leaf. Source: *The Art of Unit Testing* — test completeness. Consequence: restoring the ordinary 30-day leaf renewal threshold inside the CA rotation window could break restart while this assertion still passes. Remedy: add a successful refresh immediately before leaf expiry with the 370-day CA fixture, alongside the existing rejection at leaf expiry.

Verification reviewed: four Node integration tests, six Python checks and release configuration validation passed. No blocking findings.
