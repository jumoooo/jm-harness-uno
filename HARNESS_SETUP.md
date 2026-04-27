# Harness Kit 설치·운영 가이드

## 한 줄 요약

- **배포 위치**: 이 킷은 `E:\MY_PROJECTS\AI\my_harness` 를 루트로 합니다(다른 경로로 옮기면 동일하게 동작).
- **기본 진입점(기존)**: `python harness\scripts\harness-init.py` (Windows) / `python3 harness/scripts/harness-init.py` (Unix).
- **기본 진입점(Node CLI, 신규)**: `node harness-node/bin/harness.js init --target <repo>`
- **Shell 래퍼**: `harness/scripts/harness-init.sh` 는 **호환용**입니다. 핵심 로직은 Python 입니다.

## ⚠️ 안전·거버넌스

- Claude Desktop **전역 설정 자동 수정은 하지 않습니다**. 프로젝트 안 `.harness-kit/claude-desktop/` 에 **수동 적용 가이드**만 둡니다.
- Core asset 배포는 **무조건 덮어쓰기가 아니라** `merge + backup + incoming 제안 + 리포트` 입니다.
- 어댑터는 **스키마 호환 실패 시 즉시 실패(exit≠0)** 하며 부분 성공으로 처리하지 않습니다.

## 초기화 절차

1. 대상 레포 디렉터리로 이동하거나 `--target` 으로 지정합니다.
2. 킷 루트에서 다음을 실행합니다.

```bash
# ✅ Node CLI 권장 경로
node E:\MY_PROJECTS\AI\my_harness\harness-node\bin\harness.js init --target D:\work\my-app
```

```bash
# 🧰 기존 Python 경로(호환 유지)
python E:\MY_PROJECTS\AI\my_harness\harness\scripts\harness-init.py --target D:\work\my-app
```

3. 첫 실행 시 킷 루트에 **`.venv`** 가 생기며 `requirements.txt` 로 pip 설치를 시도합니다(현재는 표준 라이브러리 위주). `--skip-venv` 로 생략 가능합니다.

## 재실행·충돌

- 동일 파일이 이미 있고 **내용이 다르면** 기존 파일은 `.harness-kit\backups\<timestamp>\` 에 백업되고, 킷 제안본은 `.harness-kit\incoming\<timestamp>\` 에 들어갑니다.
- 리포트는 `.harness-kit\reports\merge-report-*.md` 입니다.

## Gate / Observability

- `python harness\scripts\skills.py gate-check --target <repo>`
  - 종료 코드: **0=PASS, 2=FAIL, 3=EXCEPTION**
  - 증빙: `repo\.harness-kit\artifacts\gate-evidence.json`
- `python harness\scripts\skills.py run-log --target <repo> --status PASS`
  - **증빙 파일이 없으면 실패**합니다(기록 남기지 않음).
- 실행 이력: `repo\.harness-kit\harness-runs.jsonl` (필수 필드: `schema_version`, `run_id`, `status`, `checks`, `evidence_ref`).

### Node CLI 하위 명령

- `node harness-node/bin/harness.js install-core-assets --target <repo> [--dry-run]`
- `node harness-node/bin/harness.js apply-adapters --target <repo>`
- `node harness-node/bin/harness.js gate-check --target <repo>`
- `node harness-node/bin/harness.js run-log --target <repo> --status PASS|FAIL`
- `node harness-node/bin/harness.js init --target <repo> [--dry-run]`
- `node harness-node/bin/harness.js oracle-compare --all --mode both`
- `node harness-node/bin/harness.js regression-check`

> ✅ 현재 Node CLI 경로에서 `install-core-assets` / `apply-adapters` / `gate-check` / `run-log` / `init` 모두 실행 가능합니다.
> 🔁 기존 Python 엔트리(`harness-init.py`)는 호환용으로 유지됩니다.
> 🧪 `oracle-compare`는 clean/custom/conflict 3시나리오 동등성 검증을 수행합니다.
> 🛡️ `regression-check`는 재실행 보호(backup/incoming/report)와 인코딩 충돌(BOM/CRLF) 경로를 점검합니다.

## 실패 시 롤백

1. `.harness-kit\backups\` 에서 해당 타임스탬프 폴더를 찾습니다.
2. 충돌난 경로를 백업본으로 되돌립니다.
3. `incoming` 제안본을 수동 병합할지 결정합니다.
4. 다시 `harness-init.py` 또는 `skills.py gate-check` 로 검증합니다.

## CI

- `harness/ci/README.md` 의 스니펫으로 **동일 gate-check 재실행**을 권장합니다.
