# Compose initialization plan

1. Add a one-shot initializer that receives the same configured UID:GID as the proxy, creates only missing directories in the deployment directory, and fails on non-directory paths. Gate proxy startup on its successful exit.
2. Expose only the two prepared directories to the proxy. Use local bind-backed volumes and disable volume copy-up so the engine does not require the directories during container creation.
3. Replace the host preparation workflow with plain Compose startup in the documentation, retain a compatibility launcher, and synchronize patch release metadata.
4. Verify fresh creation with a non-default UID:GID on a disposable Compose project. Check HTTPS, file and directory preservation after restarting, and refusal of invalid mount paths.
