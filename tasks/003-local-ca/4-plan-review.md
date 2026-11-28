# Plan review

- [Health dashboard](#health-dashboard)

## Health dashboard

Scope: planned certificate lifecycle. No PR diff. Architecture 95, debt 100, tests 100; composite 98/100.

```mermaid
graph LR
  Server --> CertificateStore
  CertificateStore --> OpenSSL
  Dashboard --> PublicCertificate
```

Warning: writing keys and certificates separately during initialization could leave an inconsistent authority after a crash. Publish the CA directory atomically. Never replace a damaged CA silently. Check renewal while the process runs, not just at boot.
