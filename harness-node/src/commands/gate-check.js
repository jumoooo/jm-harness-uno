const fs = require("node:fs/promises");
const path = require("node:path");
const { EXIT_CODE } = require("../lib/exit-code");

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function runGateCheck({ targetRoot, config }) {
  try {
    const gateConfig = config.gate ?? {};
    const evidenceRelativePath =
      gateConfig.evidence_relative ?? ".harness-kit/artifacts/gate-evidence.json";
    const mandatoryArtifacts = Array.isArray(gateConfig.mandatory_adapter_artifacts)
      ? gateConfig.mandatory_adapter_artifacts
      : [];

    const missingArtifacts = [];
    for (const relativePath of mandatoryArtifacts) {
      const targetPath = path.join(targetRoot, relativePath);
      // 누락 아티팩트를 수집해 FAIL 근거를 명확히 남깁니다.
      if (!(await fileExists(targetPath))) {
        missingArtifacts.push(relativePath);
      }
    }

    const decision = missingArtifacts.length === 0 ? "PASS" : "FAIL";
    const evidence = {
      schema_version: config.schema_version,
      kit_version: config.kit_version,
      decision,
      checks: {
        mandatory_adapter_artifacts: {
          status: decision,
          missing: missingArtifacts
        },
        timestamp_utc: new Date().toISOString()
      },
      target_root: targetRoot
    };

    const evidencePath = path.join(targetRoot, evidenceRelativePath);
    await fs.mkdir(path.dirname(evidencePath), { recursive: true });
    await fs.writeFile(evidencePath, JSON.stringify(evidence, null, 2), "utf8");

    if (decision === "PASS") {
      console.log(`PASS: gate evidence -> ${evidencePath}`);
      return EXIT_CODE.PASS;
    }

    console.error(`FAIL: missing adapter artifacts (${missingArtifacts.length})`);
    return EXIT_CODE.FAIL;
  } catch (error) {
    console.error("EXCEPTION: gate-check failed", error instanceof Error ? error.message : String(error));
    return EXIT_CODE.EXCEPTION;
  }
}

module.exports = { runGateCheck };
