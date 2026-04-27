#!/usr/bin/env python3
"""
Claude Desktop: 전역 설정 자동 수정 금지.
프로젝트 로컬에 수동 적용 가이드 + 프래그먼트만 생성.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

_ADAPTER_FILE = Path(__file__).resolve()
_ROOT = _ADAPTER_FILE.parent.parent / "scripts"
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

from lib.adapter_common import assert_adapter_compatible  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", type=Path, default=Path.cwd())
    args = parser.parse_args()
    target = args.target.resolve()

    cfg = assert_adapter_compatible(adapter_key="claude_desktop", adapter_file=_ADAPTER_FILE)
    out_dir = target / cfg["adapters"]["claude_desktop"].get("output_dir", ".harness-kit/claude-desktop")
    out_dir.mkdir(parents=True, exist_ok=True)

    manual = out_dir / "MANUAL_APPLY.md"
    manual.write_text(
        "\n".join(
            [
                "# Claude Desktop — 수동 적용 가이드 (자동 전역 수정 없음) 🧭",
                "",
                "1. Claude Desktop 앱을 연 뒤 **설정 > 개발자/Developer** 경로에서 프로젝트별 지침을 확인하세요.",
                "2. 아래 `settings.fragment.json`은 **참고용 스니펫**입니다. 사용자 OS의 실제 Claude 설정 파일에 **직접 병합**해야 합니다.",
                "3. 팀 정책: 전역 파일 자동 덮어쓰기는 하네스 킷에서 **수행하지 않습니다** (충돌·오염 방지).",
                "",
                "⚠️ 백업 후 편집하세요.",
                "",
            ]
        ),
        encoding="utf-8",
    )
    frag = {
        "_comment": "예시 조각 — 실제 전역 설정에 수동 병합",
        "mcpServers": {},
    }
    (out_dir / "settings.fragment.json").write_text(json.dumps(frag, indent=2), encoding="utf-8")
    print(f"OK: {manual}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
