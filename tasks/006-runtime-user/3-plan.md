# Runtime identity plan

1. Set the image user and group to `568:568` and give that identity ownership of `/data`. Let Compose inherit the image default.
2. Document fresh bind mount setup, migration from UID 1000, and access to externally supplied TLS keys. Preserve private file modes.
3. Build the image, verify the effective IDs, and exercise route and certificate persistence. Validate the patch release metadata and run the Node tests.
