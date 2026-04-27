#!/usr/bin/env python3
"""범용 System Prompt 텍스트(프로젝트 로컬)."""

from __future__ import annotations

import argparse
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

    cfg = assert_adapter_compatible(adapter_key="system_prompt", adapter_file=_ADAPTER_FILE)
    rel = cfg["adapters"]["system_prompt"].get("output_file", ".harness-kit/system-prompt/GENERIC_SYSTEM_PROMPT.md")
    out = target / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        "\n".join(
            [
                "# Generic system prompt (project-local) 🤖",
                "",
                "- You follow repository docs and integration gate evidence.",
                "- Do not edit global IDE settings without explicit user approval.",
                "",
            ]
        ),
        encoding="utf-8",
    )
    print(f"OK: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
