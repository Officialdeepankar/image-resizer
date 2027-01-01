#!/usr/bin/env bash
set -euo pipefail

container_name=image-resizer

docker info >/dev/null
if docker container inspect "$container_name" >/dev/null 2>&1; then
  docker stop "$container_name"
  docker rm "$container_name"
fi
