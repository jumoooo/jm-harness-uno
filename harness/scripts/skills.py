#!/usr/bin/env python3
"""
환경 독립 엔트리: gate-check | run-log
- exit: PASS=0, FAIL=2, EXCEPTION=3 (gate-check)
- run-log: 증빙 없으면 FAIL(2)
"""

from __future__ import annotations

import sys
from pathlib import Path

_SCRIPT_DIR = Path(__file__).resolve().parent
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))


def main() -> int:
    if len(sys.argv) < 2:
        print("사용법: skills.py gate-check [--target DIR] | skills.py run-log [--target DIR] [--status PASS|FAIL]", file=sys.stderr)
        return 2
    cmd = sys.argv[1]
    rest = sys.argv[2:]

    if cmd == "gate-check":
        from lib import gate_check

        return gate_check.main(rest)

    if cmd == "run-log":
        from lib import run_record

        return run_record.main(rest)

    print(f"알 수 없는 하위 명령: {cmd}", file=sys.stderr)
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
