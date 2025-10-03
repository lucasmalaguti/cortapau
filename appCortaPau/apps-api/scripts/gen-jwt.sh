#!/usr/bin/env bash
set -euo pipefail
mkdir -p .keys
openssl genrsa -out .keys/private.pem 2048
openssl rsa -in .keys/private.pem -pubout -out .keys/public.pem
base64 < .keys/private.pem > .keys/private.b64
base64 < .keys/public.pem > .keys/public.b64
echo "PRIVATE:"
cat .keys/private.b64
echo
echo "PUBLIC:"
cat .keys/public.b64
