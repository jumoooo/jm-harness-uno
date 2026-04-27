#!/usr/bin/env python3
"""
원커맨드 초기화 엔트리 (OS 공통).
- venv 부트스트랩(옵션)
- core assets merge
- adapters 적용
- gate-check (검증만)
- 성공 시 run-log (기록 전용; gate 증빙 필요)
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
from pathlib import Path

_SCRIPT_DIR = Path(__file__).resolve().parent
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))

from lib.paths import harness_dir_from_script, kit_root_from_script, normalize_path  # noqa: E402


def _venv_python(kit_root: Path) -> Path | None:
    if os.name == "nt":
        p = kit_root / ".venv" / "Scripts" / "python.exe"
    else:
        p = kit_root / ".venv" / "bin" / "python3"
    return p if p.is_file() else None


def _pick_interpreter(kit_root: Path, skip_venv: bool) -> Path:
    """venv 우선, 없거나 skip이면 현재 인터프리터."""
    if not skip_venv:
        vpy = _venv_python(kit_root)
        if vpy is not None:
            return vpy
    return Path(sys.executable)


def _bootstrap_venv(kit_root: Path, skip: bool) -> None:
    """재현용 venv 생성 후 pip install -r requirements.txt"""
    if skip:
        return
    req = kit_root / "requirements.txt"
    if _venv_python(kit_root) is None:
        subprocess.run([sys.executable, "-m", "venv", str(kit_root / ".venv")], check=True)
    vpy = _venv_python(kit_root)
    if vpy is None:
        raise RuntimeError("venv 생성 후 python 경로를 찾지 못했습니다.")
    if req.is_file():
        subprocess.run([str(vpy), "-m", "pip", "install", "-r", str(req)], check=False)


def main() -> int:
    parser = argparse.ArgumentParser(description="Harness kit one-shot init")
    parser.add_argument("--target", type=Path, default=Path.cwd(), help="대상 레포 루트")
    parser.add_argument("--dry-run", action="store_true", help="core asset merge만 dry-run")
    parser.add_argument("--skip-venv", action="store_true", help="venv 생성/갱신 생략")
    args = parser.parse_args()

    kit_root = kit_root_from_script(Path(__file__))
    harness_dir = harness_dir_from_script(Path(__file__))
    target = normalize_path(args.target)

    try:
        _bootstrap_venv(kit_root, skip=args.skip_venv)
    except Exception as e:
        print(f"EXCEPTION venv: {e}", file=sys.stderr)
        return 3

    interp = _pick_interpreter(kit_root, skip_venv=args.skip_venv)

    ic = [
        str(interp),
        str(harness_dir / "scripts" / "install-core-assets.py"),
        "--target",
        str(target),
    ]
    if args.dry_run:
        ic.append("--dry-run")
    r1 = subprocess.run(ic)
    if r1.returncode != 0:
        return r1.returncode

    r2 = subprocess.run(
        [str(interp), str(harness_dir / "scripts" / "apply-adapters.py"), "--target", str(target)]
    )
    if r2.returncode != 0:
        return r2.returncode

    if args.dry_run:
        print("dry-run: gate-check / run-log 생략")
        return 0

    r3 = subprocess.run(
        [str(interp), str(harness_dir / "scripts" / "skills.py"), "gate-check", "--target", str(target)]
    )
    if r3.returncode != 0:
        return r3.returncode

    r4 = subprocess.run(
        [
            str(interp),
            str(harness_dir / "scripts" / "skills.py"),
            "run-log",
            "--target",
            str(target),
            "--status",
            "PASS",
        ]
    )
    if r4.returncode != 0:
        return 2

    print(f"OK: harness 초기화 완료 -> {target}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
