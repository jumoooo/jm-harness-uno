#!/usr/bin/env sh
# Thin wrapper — 핵심 로직은 Python
set -eu
HARNESS_DIR=$(cd "$(dirname "$0")/.." && pwd)
exec python3 "$HARNESS_DIR/scripts/install-core-assets.py" "$@"
