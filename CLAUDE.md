# Zéro Fôte

Chrome extension (Manifest V3), plain JavaScript, no build step, no dependencies.

## Commits and pull requests

Every commit message and every PR title starts with a Conventional Commits prefix. The release workflow reads them to pick the next version.

| Prefix | Use it for | Version bump |
|---|---|---|
| `feat:` | a new feature users can see | minor: 1.1.0 → 1.2.0 |
| `fix:` | a bug fix | patch: 1.1.0 → 1.1.1 |
| `perf:` | a speed or cost improvement | patch |
| `feat!:`, `fix!:`, or a `BREAKING CHANGE:` line in the body | a change that breaks existing behaviour or settings | major: 1.1.0 → 2.0.0 |
| `docs:`, `style:`, `refactor:`, `test:`, `ci:`, `chore:` | everything else | none |

A scope is optional: `feat(card): ...`. When several commits land together, the biggest bump wins. A commit without a prefix is ignored, so a forgotten prefix means no release.

Never edit `"version"` in `manifest.json` by hand.

## Release pipeline

`.github/workflows/release.yml` runs on every push to `main`:

1. `scripts/bump-version.sh` reads the commits since the last change to the `"version"` line of `manifest.json`, and bumps that line.
2. If the version changed, the workflow commits `chore(release): vX.Y.Z` to `main`.
3. If the tag `vX.Y.Z` does not exist yet, `scripts/package.sh` builds `dist/zero-fote-X.Y.Z.zip` and the workflow publishes a GitHub release with that ZIP and generated notes.

Constraints:

- `main` must accept pushes from `github-actions[bot]`. If branch protection is turned on, allow it.
- `scripts/package.sh` lists the folders that go into the ZIP. If the extension needs a new top-level file or folder, add it there.
- Publishing to the Chrome Web Store stays manual: download the ZIP from the GitHub release and upload it in the developer dashboard.

## Checking locally

```bash
scripts/bump-version.sh
git checkout manifest.json
scripts/package.sh
```

The first command prints the bump the workflow would make and edits `manifest.json`; the second undoes it. The third builds the ZIP in `dist/` (ignored by git).
