#!/usr/bin/env sh
# OS에 Python3 가 있을 때의 호환 래퍼 (Windows는 python harness/scripts/harness-init.py 권장)
set -eu
HARNESS_DIR=$(cd "$(dirname "$0")/.." && pwd)
KIT_DIR=$(cd "$HARNESS_DIR/.." && pwd)
exec python3 "$HARNESS_DIR/scripts/harness-init.py" "$@"
