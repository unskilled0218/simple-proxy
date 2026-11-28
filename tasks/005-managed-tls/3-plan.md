# Managed TLS plan

1. Resolve the managed store path before starting OpenSSL in a staging directory.
2. Separate the CA rotation warning from certificate validity checks. Reuse a valid matching leaf during the warning window and refuse new issuance there.
3. Test relative first startup, restart during the rotation window, and expiry. Run the Node suite and local release checks.
4. Document the behavior and synchronize the patch release metadata for 0.3.1.
