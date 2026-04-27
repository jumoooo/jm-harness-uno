"""harness-config.json 로드."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


def load_harness_config(harness_dir: Path) -> dict[str, Any]:
    path = harness_dir / "harness-config.json"
    if not path.is_file():
        raise FileNotFoundError(f"harness-config.json 없음: {path}")
    with path.open(encoding="utf-8") as f:
        return json.load(f)
