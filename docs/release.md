# Publish a release

- [Prepare](#prepare)
- [Publish](#publish)

## Prepare

The release scripts come from [release-template at fb9ed14](https://git.lan/dev/release-template/src/commit/fb9ed14e74eac368b02d381836bf6b1fd3c13235). Review the repository, image, and login in `scripts/release.json`. This checkout targets `git.lan/dev/simple-proxy`. The repository must exist and match both the fetch URL and the single push URL of `origin`.

Set `VERSION`, synchronize `package.json` and `package-lock.json`, update the README, and point the configuration at `docs/releases/<version>.md`. Use Bash, Python 3.11+, Git, curl, and a Docker Buildx builder supporting `linux/amd64` and `linux/arm64`. Provide Git authentication and a private, user-owned Gitea token file at `~/.config/token/git` (mode `0600` or `0400`). The account needs repository and package write access.

Run `./scripts/release.sh --validate` for a local configuration check. Run `python3 -B -m unittest discover -s tests` for fixture-based release tests. Neither needs production credentials.

## Publish

Commit and push the complete release to `main`. From that clean checkout, with no concurrent package writers, run `./scripts/release.sh`. It publishes the multi-platform image at `git.lan/dev/simple-proxy:<version>` and `:latest`, creates the annotated `v<version>` tag and Gitea release, and links the package to the repository. For new links, the pinned template supports stable Gitea 1.25.x or 28.2.0.

If a run fails, keep its checkout and local transaction state. Inspect the reported stage and remote objects before retrying. See the [pinned publication and recovery guide](https://git.lan/dev/release-template/src/commit/fb9ed14e74eac368b02d381836bf6b1fd3c13235/docs/bash-publication.md).
