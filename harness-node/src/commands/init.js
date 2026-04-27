const { runInstallCoreAssets } = require("./install-core-assets");
const { runApplyAdapters } = require("./apply-adapters");
const { runGateCheck } = require("./gate-check");
const { runLog } = require("./run-log");
const { EXIT_CODE } = require("../lib/exit-code");

async function runInit({ targetRoot, dryRun, config, kitRoot }) {
  const installExitCode = await runInstallCoreAssets({ targetRoot, dryRun, kitRoot, config });
  if (installExitCode !== EXIT_CODE.PASS) {
    return installExitCode;
  }

  const adapterExitCode = await runApplyAdapters({ targetRoot, config });
  if (adapterExitCode !== EXIT_CODE.PASS) {
    return adapterExitCode;
  }

  if (dryRun) {
    console.log("PASS: dry-run 모드라 gate-check/run-log를 생략합니다.");
    return EXIT_CODE.PASS;
  }

  const gateExitCode = await runGateCheck({ targetRoot, config });
  if (gateExitCode !== EXIT_CODE.PASS) {
    return gateExitCode;
  }

  const logExitCode = await runLog({ targetRoot, config, status: "PASS" });
  if (logExitCode !== EXIT_CODE.PASS) {
    return logExitCode;
  }

  console.log(`PASS: harness init completed -> ${targetRoot}`);
  return EXIT_CODE.PASS;
}

module.exports = { runInit };
