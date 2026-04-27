# CI 재검증 훅 (게이트 자기검증 보강)

## 목적

로컬에서 `gate-check`와 `run-log`가 분리되어 있어도, CI에서 동일 명령을 **재실행**하면 증빙 조작 위험을 줄일 수 있습니다.

## GitHub Actions 예시 스니펫

```yaml
- name: Harness gate-check (재검증)
  run: python harness/scripts/skills.py gate-check --target ${{ github.workspace }}
  working-directory: path/to/repo-with-harness-files
```

> 킷을 별도 디렉터리에 두고 대상 레포만 체크아웃한 경우, `harness/` 경로를 맞추거나 `PYTHONPATH`에 킷의 `harness/scripts`를 추가하세요.

## 종료 코드 규약

| 코드 | 의미   |
| ---- | ------ |
| 0    | PASS   |
| 2    | FAIL   |
| 3    | EXCEPTION |

## 🤝 운영 메모

- PR 게이트에서는 **PASS(0)** 만 머지 허용으로 두는 것을 권장합니다.
- `run-log`는 **로컬 또는 배포 파이프라인**에서 증빙이 있을 때만 호출하세요.
