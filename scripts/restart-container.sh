#!/usr/bin/env bash
set -euo pipefail

region=ap-south-1
image_uri_file=/opt/image-resizer/image-uri.txt

if [[ ! -s "$image_uri_file" ]]; then
  printf 'Missing or empty image URI file: %s\n' "$image_uri_file" >&2
  exit 1
fi

image_uri=$(<"$image_uri_file")
case "$image_uri" in
  *.dkr.ecr.ap-south-1.amazonaws.com/image-resizer:*) ;;
  *)
    printf 'Unexpected ECR image URI: %s\n' "$image_uri" >&2
    exit 1
    ;;
esac

registry="${image_uri%%/*}"
aws ecr get-login-password --region "$region" |
  docker login --username AWS --password-stdin "$registry"
docker pull "$image_uri"
docker run \
  --detach \
  --restart unless-stopped \
  --name image-resizer \
  --publish 8080:80 \
  "$image_uri"
