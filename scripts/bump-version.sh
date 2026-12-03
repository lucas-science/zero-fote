#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

current=$(sed -nE 's/.*"version": "([0-9]+\.[0-9]+\.[0-9]+)".*/\1/p' manifest.json)
base=$(git log -1 --format=%H -G'"version"' -- manifest.json)
messages=$(git log --format=%B "${base:+$base..}HEAD")

bump=""
if grep -qE '^[a-z]+(\([^)]*\))?!:|^BREAKING CHANGE' <<<"$messages"; then
  bump=major
elif grep -qE '^feat(\([^)]*\))?:' <<<"$messages"; then
  bump=minor
elif grep -qE '^(fix|perf)(\([^)]*\))?:' <<<"$messages"; then
  bump=patch
fi

IFS=. read -r major minor patch <<<"$current"
case "$bump" in
  major) next="$((major + 1)).0.0" ;;
  minor) next="$major.$((minor + 1)).0" ;;
  patch) next="$major.$minor.$((patch + 1))" ;;
  *) next="$current" ;;
esac

if [ "$next" != "$current" ]; then
  sed -i -E "s/(\"version\": \")[^\"]+/\1$next/" manifest.json
fi

echo "bump=$bump"
echo "version=$next"
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "bump=$bump" >>"$GITHUB_OUTPUT"
  echo "version=$next" >>"$GITHUB_OUTPUT"
fi
