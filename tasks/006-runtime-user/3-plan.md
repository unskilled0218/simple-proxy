# Runtime identity plan

1. Set the image user and group to `568:568` and give that identity ownership of `/data`. Let Compose inherit the image default.
2. Document fresh bind mount setup, migration from UID 1000, and access to externally supplied TLS keys. Preserve private file modes.
3. Build the image and verify the effective IDs. Create a route and CA on a disposable Docker volume, then verify both persist in a replacement container. Validate the patch release metadata and run the Node tests.
