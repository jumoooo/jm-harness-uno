#!/usr/bin/env python3
"""Cursor 프로젝트 로컬 산출물(매니페스트). 전역 IDE 설정 직접 수정 없음."""

from __future__ import annotations

import argparse
import sys
from datetime import datetime, timezone
from pathlib import Path

_ADAPTER_FILE = Path(__file__).resolve()
_ROOT = _ADAPTER_FILE.parent.parent / "scripts"
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

from lib.adapter_common import assert_adapter_compatible, write_json  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", type=Path, default=Path.cwd())
    args = parser.parse_args()
    target = args.target.resolve()

    cfg = assert_adapter_compatible(adapter_key="cursor", adapter_file=_ADAPTER_FILE)
    manifest_rel = cfg["adapters"]["cursor"].get("manifest_relative", ".harness-kit/adapters/cursor-manifest.json")
    manifest_path = target / manifest_rel

    data = {
        "adapter": "cursor",
        "schema_version": cfg.get("schema_version"),
        "kit_version": cfg.get("kit_version"),
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "notes": "프로젝트 로컬 규칙은 core-assets로 병합됨. 전역 Cursor 설정은 수정하지 않음.",
    }
    write_json(manifest_path, data)
    print(f"OK: {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
