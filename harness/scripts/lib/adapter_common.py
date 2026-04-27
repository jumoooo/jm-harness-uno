"""어댑터 공통: SoT에서 호환성 검사 후 실패 시 즉시 중단."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

from .config_load import load_harness_config


def kit_harness_dir(adapter_file: Path) -> Path:
    """harness/adapters/foo 기준으로 harness/ 디렉터리."""
    return adapter_file.resolve().parent.parent


def assert_adapter_compatible(
    *,
    adapter_key: str,
    adapter_file: Path,
) -> dict[str, Any]:
    """
    harness-config의 adapters.<key> 호환 목록과 schema_version/kit_version 점검.
    불일치 시 stderr 메시지 후 SystemExit(2).
    """
    hdir = kit_harness_dir(adapter_file)
    cfg = load_harness_config(hdir)
    schema = cfg.get("schema_version")
    adapters = cfg.get("adapters", {})
    block = adapters.get(adapter_key)
    if not block:
        print(f"FAIL: harness-config에 adapters.{adapter_key} 정의 없음", file=sys.stderr)
        raise SystemExit(2)
    compat = block.get("compatible_schema_versions", [])
    if schema not in compat:
        print(
            f"FAIL: 스키마 호환 불가 — 현재 schema_version={schema!r}, "
            f"허용 목록={compat!r} ({adapter_key})",
            file=sys.stderr,
        )
        raise SystemExit(2)
    return cfg


def write_json(path: Path, data: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
