"""
harness-runs.jsonl append: gate 증빙이 있을 때만 기록 (증빙 누락 시 실패).
"""

from __future__ import annotations

import json
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .config_load import load_harness_config
from .paths import harness_dir_from_script


REQUIRED_RUN_FIELDS = ("schema_version", "run_id", "status", "checks", "evidence_ref")


def append_run_log(
    *,
    harness_dir: Path,
    target_root: Path,
    status: str,
) -> Path:
    """게이트 증빙 파일이 없거나 필수 필드가 없으면 예외 또는 실패."""
    cfg = load_harness_config(harness_dir)
    runs_rel = cfg.get("runs_log", {}).get("path_relative", ".harness-kit/harness-runs.jsonl")
    require_evidence = cfg.get("runs_log", {}).get("require_evidence_ref", True)
    gate_evidence_rel = cfg.get("gate", {}).get("evidence_relative", ".harness-kit/artifacts/gate-evidence.json")
    evidence_path = target_root / gate_evidence_rel

    evidence_data: dict[str, Any] = {}
    if require_evidence:
        if not evidence_path.is_file():
            raise FileNotFoundError(f"증빙 없음 — run-log 거부: {evidence_path}")
        evidence_data = json.loads(evidence_path.read_text(encoding="utf-8"))
        for k in ("schema_version", "checks"):
            if k not in evidence_data:
                raise ValueError(f"gate 증빙에 필수 키 누락: {k}")
        evidence_ref = str(evidence_path.resolve())
    else:
        evidence_ref = ""

    run_id = str(uuid.uuid4())
    record: dict[str, Any] = {
        "schema_version": cfg.get("schema_version", "2026-04-v1"),
        "run_id": run_id,
        "status": status,
        "checks": evidence_data.get("checks", {}) if require_evidence else {},
        "evidence_ref": evidence_ref,
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "kit_version": cfg.get("kit_version"),
        "decision": evidence_data.get("decision") if require_evidence else status,
        "outcome": "success" if status == "PASS" else str(status).lower(),
    }

    for f in REQUIRED_RUN_FIELDS:
        val = record.get(f)
        if val in (None, ""):
            if f == "evidence_ref" and not require_evidence:
                continue
            raise ValueError(f"harness-runs 레코드 필수 필드 누락/빈 값: {f}")

    out_path = target_root / runs_rel
    out_path.parent.mkdir(parents=True, exist_ok=True)
    line = json.dumps(record, ensure_ascii=False)
    with out_path.open("a", encoding="utf-8") as f:
        f.write(line + "\n")
    return out_path


def main(argv: list[str] | None = None) -> int:
    """CLI: run-log --target <dir> --status PASS|FAIL"""
    argv = argv if argv is not None else sys.argv[1:]
    target = Path.cwd().resolve()
    status = "PASS"
    i = 0
    while i < len(argv):
        if argv[i] == "--target" and i + 1 < len(argv):
            target = Path(argv[i + 1]).expanduser().resolve()
            i += 2
            continue
        if argv[i] == "--status" and i + 1 < len(argv):
            status = argv[i + 1]
            i += 2
            continue
        i += 1

    harness_dir = harness_dir_from_script(Path(__file__))
    try:
        p = append_run_log(harness_dir=harness_dir, target_root=target, status=status)
        print(f"OK: appended run log -> {p}")
        return 0
    except Exception as e:
        print(f"FAIL: {e}", file=sys.stderr)
        return 2
