"""
gate-check: 검증만 수행하고 증빙 JSON을 기록.
run-log와 역할 분리(자기검증 완화).
종료 코드: PASS=0, FAIL=2, EXCEPTION=3
"""

from __future__ import annotations

import json
import sys
import traceback
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from .config_load import load_harness_config
from .paths import detect_repo_root, harness_dir_from_script


def run_gate_check(*, harness_dir: Path, target_root: Path) -> int:
    """
    Returns exit code 0 / 2 / 3.
    """
    try:
        cfg = load_harness_config(harness_dir)
        gate = cfg.get("gate", {})
        rel_evidence = gate.get("evidence_relative", ".harness-kit/artifacts/gate-evidence.json")
        mandatory = list(gate.get("mandatory_adapter_artifacts", []))

        missing: list[str] = []
        for rel in mandatory:
            p = target_root / rel
            if not p.is_file():
                missing.append(rel)

        checks = {
            "mandatory_adapter_artifacts": {"status": "PASS" if not missing else "FAIL", "missing": missing},
            "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        }
        decision = "PASS" if not missing else "FAIL"

        evidence: dict[str, Any] = {
            "schema_version": cfg.get("schema_version"),
            "kit_version": cfg.get("kit_version"),
            "decision": decision,
            "checks": checks,
            "target_root": str(target_root.resolve()),
        }

        out = target_root / rel_evidence
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(evidence, ensure_ascii=False, indent=2), encoding="utf-8")

        return 0 if decision == "PASS" else 2
    except Exception:
        # 예외 경로: 증빙 최소 기록 시도
        try:
            err_path = target_root / ".harness-kit" / "artifacts" / "gate-exception.txt"
            err_path.parent.mkdir(parents=True, exist_ok=True)
            err_path.write_text(traceback.format_exc(), encoding="utf-8")
        except OSError:
            pass
        return 3


def main(argv: list[str] | None = None) -> int:
    argv = argv if argv is not None else sys.argv[1:]
    # 사용법: gate_check.py --target <dir>  (기본 cwd)
    target = detect_repo_root()
    i = 0
    while i < len(argv):
        if argv[i] == "--target" and i + 1 < len(argv):
            target = Path(argv[i + 1]).expanduser().resolve()
            i += 2
            continue
        i += 1

    harness_dir = harness_dir_from_script(Path(__file__))
    return run_gate_check(harness_dir=harness_dir, target_root=target)
