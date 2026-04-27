const path = require("node:path");
const { loadConfig } = require("./lib/config");
const { EXIT_CODE } = require("./lib/exit-code");
const { runGateCheck } = require("./commands/gate-check");
const { runLog } = require("./commands/run-log");
const { runInstallCoreAssets } = require("./commands/install-core-assets");
const { runApplyAdapters } = require("./commands/apply-adapters");
const { runInit } = require("./commands/init");
const { runOracleCompare } = require("./commands/oracle-compare");
const { runRegressionCheck } = require("./commands/regression-check");

function parseArgs(argv) {
  const parsed = {
    command: "",
    target: process.cwd(),
    status: "PASS",
    dryRun: false,
    mode: "both",
    all: false
  };

  if (argv.length > 0) {
    parsed.command = String(argv[0]);
  }

  for (let index = 1; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--target" && index + 1 < argv.length) {
      parsed.target = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--status" && index + 1 < argv.length) {
      parsed.status = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--dry-run") {
      parsed.dryRun = true;
    }
    if (token === "--mode" && index + 1 < argv.length) {
      parsed.mode = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--all") {
      parsed.all = true;
    }
  }

  return parsed;
}

function printUsage() {
  console.log("Usage:");
  console.log("  harness gate-check --target <dir>");
  console.log("  harness run-log --target <dir> --status PASS|FAIL");
  console.log("  harness install-core-assets --target <dir> [--dry-run]");
  console.log("  harness apply-adapters --target <dir>");
  console.log("  harness init --target <dir> [--dry-run]");
  console.log("  harness oracle-compare [--all] [--mode normalized|raw|both]");
  console.log("  harness regression-check");
}

async function runCli(argv) {
  const { command, target, status, dryRun, mode, all } = parseArgs(argv);
  if (!command || command === "--help" || command === "-h" || command === "help") {
    printUsage();
    return command ? EXIT_CODE.PASS : EXIT_CODE.FAIL;
  }

  try {
    const kitRoot = path.resolve(__dirname, "..", "..");
    const targetRoot = path.resolve(target);
    const { config } = await loadConfig(kitRoot);

    if (command === "gate-check") {
      return runGateCheck({ targetRoot, config });
    }

    if (command === "run-log") {
      return runLog({ targetRoot, config, status });
    }

    if (command === "install-core-assets") {
      return runInstallCoreAssets({ targetRoot, dryRun, kitRoot, config });
    }

    if (command === "apply-adapters") {
      return runApplyAdapters({ targetRoot, config });
    }

    if (command === "init") {
      return runInit({ targetRoot, dryRun, config, kitRoot });
    }

    if (command === "oracle-compare") {
      return runOracleCompare({ kitRoot, mode, all });
    }

    if (command === "regression-check") {
      return runRegressionCheck({ kitRoot });
    }

    console.error(`FAIL: 지원하지 않는 명령어입니다. (${command})`);
    printUsage();
    return EXIT_CODE.FAIL;
  } catch (error) {
    console.error("EXCEPTION:", error instanceof Error ? error.message : String(error));
    return EXIT_CODE.EXCEPTION;
  }
}

module.exports = { runCli };
