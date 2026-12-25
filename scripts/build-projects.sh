#!/usr/bin/env bash
set -euo pipefail

root="$PWD/out"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

build_project() (
  name="$1"
  revision="$2"
  echo "Building $name at $revision"
  git init -q "$work/$name"
  cd "$work/$name"
  git fetch -q --depth=1 "https://github.com/nesza0146/$name.git" "$revision"
  git checkout -q --detach FETCH_HEAD
  test "$(git rev-parse HEAD)" = "$revision"
  npm ci --no-audit --no-fund
  REPOSITORY_UPDATED="$(git log -1 --format=%cI)" npm run build
  test -s dist/index.html
  mkdir -p "$root/$name"
  cp -R dist/. "$root/$name/"
)

# Pin the versions reviewed for this release.
build_project pc-check e693465571a79b6103f899b1bb9c6b0a09b09b7e
build_project minecraft-tool 7ac0ec2fb0652799e2e15279221bcb7b02b1fb42
