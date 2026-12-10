# Publish a release

- [Prepare](#prepare)
- [Publish](#publish)
- [Recovery](#recovery)

## Prepare

The release scripts come from [release-template at 507e85a](https://git.l.an/dev/release-template/src/commit/507e85a0247723c836f8554216d41e1803673603). Review the repository, image, and login in `scripts/release.json`. This checkout targets `git.l.an/dev/simple-proxy`. The repository must exist and match both the fetch URL and the single push URL of `origin`.

`VERSION` is the next version to publish. Set it, synchronize `package.json` and `package-lock.json`, and update the README. The script generates `docs/releases/<version>.md` from commit subjects since the last published tag, so review those subjects before publishing: the text becomes public. Do not pre-create the notes file; an existing file is never overwritten.

Use a full, clean, already-pushed `main` and a Git identity with permission to push metadata commits to `main`. The script itself writes the preparation commit and the post-release version bump. Use Bash, Python 3.11+, Git, curl, and a Docker Buildx builder supporting `linux/amd64` and `linux/arm64`. If a platform is missing, publication runs the privileged emulation installer on the selected Docker host; confirm host authorization first. See [platform preparation](https://git.l.an/dev/release-template/src/commit/507e85a0247723c836f8554216d41e1803673603/docs/platform-preparation.md).

Provide Git authentication and a private, user-owned Gitea token file at `~/.config/token/git` (mode `0600` or `0400`). The account needs repository and package write access.

Run `./scripts/release.sh --validate` for a local configuration check. Run `python3 -B -m unittest discover -s tests` for fixture-based release tests. Neither needs production credentials, Docker, or network access.

## Publish

Commit and push the complete release to `main`, then run from that clean checkout:

```bash
./scripts/release.sh
```

Exclude all other publication and package association writers, including UI actions and in-flight requests, until it finishes.

With schema 2, the script first pushes `Prepare release v<version>` to `main`. That commit adds generated notes and updates the notes pointer in `scripts/release.json`. Publication then builds or reuses the multi-platform image at `git.l.an/dev/simple-proxy:<version>` and `:latest`, creates the annotated `v<version>` tag and Gitea release, and links the package to the repository.

After publication and package association are verified, a second commit advances only `VERSION` to the next minor version (`0.8.0` becomes `0.9.0`) and pushes. Major bumps stay manual: edit `VERSION` before releasing. An immediate rerun with no new commits does not publish the next version. A failed or ambiguous publication leaves `VERSION` unchanged.

Accepted source commits and remote objects are not rolled back automatically. Inspect the reported stage and remote objects before retrying. See the [release process](https://git.l.an/dev/release-template/src/commit/507e85a0247723c836f8554216d41e1803673603/docs/release-process.md) and [publication and recovery guide](https://git.l.an/dev/release-template/src/commit/507e85a0247723c836f8554216d41e1803673603/docs/bash-publication.md).

## Recovery

Never force-push a generated commit. If a source push is rejected, fix permissions or branch protection and rerun from clean, synchronized `main`. If the remote accepted a commit but local synchronization was interrupted, fetch, inspect `git log HEAD..origin/main`, and fast-forward with `git merge --ff-only origin/main` after confirming the commit. A prepared commit can be reused. See [source commit recovery](https://git.l.an/dev/release-template/src/commit/507e85a0247723c836f8554216d41e1803673603/docs/release-process.md#source-commit-recovery) and [retry states](https://git.l.an/dev/release-template/src/commit/507e85a0247723c836f8554216d41e1803673603/docs/bash-publication.md#retry-states).
