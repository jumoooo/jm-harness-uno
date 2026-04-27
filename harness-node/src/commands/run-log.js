const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { EXIT_CODE } = require("../lib/exit-code");

async function runLog({ targetRoot, config, status = "PASS" }) {
  try {
    const runsLogConfig = config.runs_log ?? {};
    const gateConfig = config.gate ?? {};

    const runsLogRelativePath = runsLogConfig.path_relative ?? ".harness-kit/harness-runs.jsonl";
    const requireEvidenceRef = runsLogConfig.require_evidence_ref !== false;
    const gateEvidenceRelativePath =
      gateConfig.evidence_relative ?? ".harness-kit/artifacts/gate-evidence.json";

    const evidencePath = path.join(targetRoot, gateEvidenceRelativePath);
    let evidence = {};

    if (requireEvidenceRef) {
      const evidenceText = await fs.readFile(evidencePath, "utf8");
      evidence = JSON.parse(evidenceText);

      // 증빙 필수 키가 없으면 run-log 기록을 거부합니다.
      if (!evidence.schema_version || !evidence.checks) {
        console.error("FAIL: evidence 필수 키(schema_version/checks) 누락");
        return EXIT_CODE.FAIL;
      }
    }

    const runRecord = {
      schema_version: config.schema_version ?? "2026-04-v1",
      run_id: crypto.randomUUID(),
      status,
      checks: requireEvidenceRef ? evidence.checks : {},
      evidence_ref: requireEvidenceRef ? evidencePath : "",
      timestamp_utc: new Date().toISOString(),
      kit_version: config.kit_version,
      decision: requireEvidenceRef ? evidence.decision : status,
      outcome: status === "PASS" ? "success" : String(status).toLowerCase()
    };

    const runsLogPath = path.join(targetRoot, runsLogRelativePath);
    await fs.mkdir(path.dirname(runsLogPath), { recursive: true });
    await fs.appendFile(runsLogPath, `${JSON.stringify(runRecord)}\n`, "utf8");
    console.log(`PASS: appended run log -> ${runsLogPath}`);
    return EXIT_CODE.PASS;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (String(errorMessage).includes("ENOENT")) {
      console.error("FAIL: 증빙 없음 — run-log 거부");
      return EXIT_CODE.FAIL;
    }
    console.error("EXCEPTION: run-log failed", errorMessage);
    return EXIT_CODE.EXCEPTION;
  }
}

module.exports = { runLog };
