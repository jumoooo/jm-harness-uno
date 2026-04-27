# Harness Kit (배포 패키지)

## 디렉터리

| 경로 | 역할 |
| --- | --- |
| `harness-config.json` | SoT — 스키마 버전, 게이트, 어댑터 호환 범위 |
| `core-assets/` | 대상 레포에 **병합**되는 템플릿 트리 |
| `adapters/` | Cursor / Claude Desktop / System Prompt (프로젝트 로컬 산출물) |
| `scripts/` | `harness-init.py`, `skills.py`, `install-core-assets.py`, `apply-adapters.py` |
| `ci/` | CI 재검증 스니펫·설명 |

## 원커맨드

```bash
python scripts/harness-init.py --target /path/to/repo
```

## 단계별 명령 (디버깅용)

```bash
python scripts/install-core-assets.py --target /path/to/repo
python scripts/install-core-assets.py --target /path/to/repo --dry-run
python scripts/apply-adapters.py --target /path/to/repo
python scripts/skills.py gate-check --target /path/to/repo
python scripts/skills.py run-log --target /path/to/repo --status PASS
```

## 정책 요약

- 진입점: **Python 우선**, `.sh` 는 thin wrapper.
- Core asset: **merge + backup + incoming + 리포트** (무조건 copy 금지 아님).
- Gate 실행(`gate-check`)과 실행 기록(`run-log`) **역할 분리**.
- 어댑터: **호환 스키마 불일치 시 즉시 실패**.
