#!/usr/bin/env python3
"""
Core asset 설치: merge + backup + 리포트 (--dry-run 지원).
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

# 패키지 경로 추가 (editable install 없이 실행)
_SCRIPT_DIR = Path(__file__).resolve().parent
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))

from lib.config_load import load_harness_config  # noqa: E402
from lib.merge_assets import merge_tree  # noqa: E402
from lib.paths import harness_dir_from_script, normalize_path  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Install harness core assets into target repo")
    parser.add_argument("--target", type=Path, default=Path.cwd(), help="대상 레포 루트")
    parser.add_argument("--dry-run", action="store_true", help="실제 쓰기 없이 시뮬레이션")
    args = parser.parse_args()

    harness_dir = harness_dir_from_script(Path(__file__))
    cfg = load_harness_config(harness_dir)
    core_rel = cfg.get("core_assets_root", "core-assets")
    source_root = normalize_path(harness_dir / core_rel)
    dest_root = normalize_path(args.target)

    if not source_root.is_dir():
        print(f"FAIL: core-assets 경로 없음: {source_root}", file=sys.stderr)
        return 2

    result, report_path = merge_tree(
        source_root=source_root,
        dest_root=dest_root,
        dry_run=bool(args.dry_run),
    )
    print(f"merge: copied={len(result.copied)} skipped={len(result.skipped_identical)} conflicts={len(result.conflicts)}")
    if not args.dry_run and report_path.is_file():
        print(f"report: {report_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
