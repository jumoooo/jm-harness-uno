"""
Core asset 배포: merge + backup + 충돌 리포트 (단순 무조건 copy 금지).
"""

from __future__ import annotations

import hashlib
import shutil
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterable


def _file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


@dataclass
class MergeResult:
    copied: list[str] = field(default_factory=list)
    skipped_identical: list[str] = field(default_factory=list)
    conflicts: list[str] = field(default_factory=list)
    backups: list[str] = field(default_factory=list)


def merge_tree(
    *,
    source_root: Path,
    dest_root: Path,
    dry_run: bool,
    run_ts: str | None = None,
) -> tuple[MergeResult, Path]:
    """
    source_root 이하를 dest_root 거울 구조로 배치.
    - 대상이 없으면 복사
    - 내용 동일(sha256)이면 스킵
    - 내용 다르면 백업 후 새 파일 적용 안 함 → 충돌 기록만 (사용자 커스텀 보호)
      실제 운영에서는 "새 파일을 다른 이름으로 두고" 안내하는 편이 안전할 수 있음.
      여기서는 계획의 '백업 + 충돌 리포트'에 맞춰 기존 파일을 백업하고,
      충돌 시에는 소스 파일을 `.harness-kit/incoming/<relpath>` 에 두어 수동 병합 유도.
    """
    run_ts = run_ts or datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup_root = dest_root / ".harness-kit" / "backups" / run_ts
    incoming_root = dest_root / ".harness-kit" / "incoming" / run_ts
    report_dir = dest_root / ".harness-kit" / "reports"
    result = MergeResult()

    if not source_root.is_dir():
        raise NotADirectoryError(source_root)

    for src in _walk_files(source_root):
        rel = src.relative_to(source_root).as_posix()
        dst = dest_root / rel
        dst.parent.mkdir(parents=True, exist_ok=True)

        if not dst.exists():
            if dry_run:
                result.copied.append(rel)
                continue
            shutil.copy2(src, dst)
            result.copied.append(rel)
            continue

        if _file_sha256(src) == _file_sha256(dst):
            result.skipped_identical.append(rel)
            continue

        # 충돌: 기존 사용자 파일 보호 — 백업 + incoming에 제안본 배치
        if dry_run:
            result.conflicts.append(rel)
            continue

        backup_root.mkdir(parents=True, exist_ok=True)
        incoming_root.mkdir(parents=True, exist_ok=True)
        backup_path = backup_root / rel
        backup_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(dst, backup_path)
        result.backups.append(rel)

        incoming_path = incoming_root / rel
        incoming_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, incoming_path)
        result.conflicts.append(rel)

    report_dir.mkdir(parents=True, exist_ok=True)
    report_path = report_dir / f"merge-report-{run_ts}.md"
    if not dry_run:
        report_path.write_text(_render_report(run_ts, result, incoming_root), encoding="utf-8")
    return result, report_path


def _walk_files(root: Path) -> Iterable[Path]:
    for p in sorted(root.rglob("*")):
        if p.is_file():
            yield p


def _render_report(run_ts: str, result: MergeResult, incoming_root: Path) -> str:
    lines = [
        f"# Core asset merge report ({run_ts})",
        "",
        "- copied: 새로 배치한 파일 수 = %d" % len(result.copied),
        "- skipped_identical: 동일 내용으로 스킵 = %d" % len(result.skipped_identical),
        "- conflicts: 기존 파일과 상이(백업 + incoming 제안) = %d" % len(result.conflicts),
        "",
        "## Copied",
        *[f"- `{c}`" for c in result.copied],
        "",
        "## Skipped (identical)",
        *[f"- `{s}`" for s in result.skipped_identical],
        "",
        "## Conflicts (backup + incoming)",
        *[f"- `{c}` → incoming: `{incoming_root}`" for c in result.conflicts],
        "",
    ]
    return "\n".join(lines) + "\n"
