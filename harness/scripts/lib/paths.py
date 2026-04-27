"""
경로 정규화 및 레포/킷 루트 해석 (Win/macOS/Linux 공통).
"""

from __future__ import annotations

import os
from pathlib import Path


def normalize_path(path: str | os.PathLike[str]) -> Path:
    """절대 경로로 정규화(해상, 심볼릭 링크는 resolve)."""
    return Path(path).expanduser().resolve()


def detect_repo_root(start: Path | None = None) -> Path:
    """
    대상 레포 루트. 기본은 현재 작업 디렉터리.
    (향후 .git / 마커 파일 탐색을 추가할 수 있음)
    """
    base = normalize_path(start or Path.cwd())
    return base


def kit_root_from_script(script_file: Path) -> Path:
    """
    harness/scripts/foo.py 기준으로 하네스 킷 루트(my_harness)를 추정.
    구조: <kit>/harness/scripts/<script>
    """
    scripts = normalize_path(script_file).parent
    harness_dir = scripts.parent
    kit_root = harness_dir.parent
    return kit_root


def harness_dir_from_script(script_file: Path) -> Path:
    """harness/ 디렉터리 (config, core-assets, adapters 포함)."""
    p = normalize_path(script_file).resolve()
    # harness/scripts/lib/*.py → 상위 3단계, harness/scripts/*.py → 상위 2단계
    if p.parent.name == "lib":
        return p.parent.parent.parent
    return p.parent.parent
