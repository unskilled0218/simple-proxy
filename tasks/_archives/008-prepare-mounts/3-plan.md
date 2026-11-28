# Mount preparation plan

1. Add a host startup script that resolves the Compose user and prepares missing `data` and `tls` directories before invoking Compose. Preserve existing directories.
   Stage each missing directory privately and publish it without overwriting another path. Abort startup on setup errors.
2. Disable Compose's automatic creation of both bind sources. Keep TLS read-only inside the container.
3. Update deployment and release documentation. Verify permissions, ownership, repeat starts and refusal of invalid paths or identities using a temporary deployment.
