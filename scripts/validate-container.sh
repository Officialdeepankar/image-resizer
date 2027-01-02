#!/usr/bin/env bash
set -euo pipefail

for ((attempt = 1; attempt <= 30; attempt++)); do
  if curl --fail --silent http://127.0.0.1:8080/ >/dev/null; then
    exit 0
  fi
  sleep 2
done

printf 'Image Resizer did not become healthy on port 8080.\n' >&2
docker logs image-resizer >&2 || true
exit 1
