#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

version=$(sed -nE 's/.*"version": "([0-9]+\.[0-9]+\.[0-9]+)".*/\1/p' manifest.json)
out="dist/zero-fote-$version.zip"
mkdir -p dist
rm -f "$out"
zip -qr "$out" manifest.json background.js content popup onboarding shared icons -x '*.DS_Store'
echo "$out"
