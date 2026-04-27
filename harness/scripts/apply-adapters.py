#!/usr/bin/env python3
"""
어댑터 엔트리: Cursor / Claude Desktop / System Prompt 순차 실행.
호환 불가 시 non-zero 종료 (부분 성공 없음).
"""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

_SCRIPT_DIR = Path(__file__).resolve().parent
_ADapters = _SCRIPT_DIR.parent / "adapters"
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", type=Path, default=Path.cwd())
    args = parser.parse_args()
    target = args.target.resolve()

    ordered = [
        _ADapters / "cursor-adapter.py",
        _ADapters / "claude-desktop-adapter.py",
        _ADapters / "system-prompt-adapter.py",
    ]
    py = sys.executable
    for script in ordered:
        if not script.is_file():
            print(f"FAIL: 어댑터 스크립트 없음: {script}", file=sys.stderr)
            return 2
        r = subprocess.run(
            [str(py), str(script), "--target", str(target)],
            check=False,
        )
        if r.returncode != 0:
            print(f"FAIL: adapter 종료 코드 {r.returncode} ({script.name})", file=sys.stderr)
            return r.returncode if r.returncode != 0 else 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
