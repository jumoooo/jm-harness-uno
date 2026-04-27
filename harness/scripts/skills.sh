#!/usr/bin/env sh
# Thin wrapper — gate-check / run-log 는 Python 구현이 단일 정본
set -eu
HARNESS_DIR=$(cd "$(dirname "$0")/.." && pwd)
exec python3 "$HARNESS_DIR/scripts/skills.py" "$@"
