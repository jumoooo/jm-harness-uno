const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { EXIT_CODE } = require("../lib/exit-code");

function runOracleCompare({ kitRoot, mode = "both", all = false }) {
  const scriptPath = path.join(kitRoot, "harness-node", "scripts", "oracle-compare.mjs");
  const args = [scriptPath, "--mode", mode];
  if (all) {
    args.push("--all");
  }

  const result = spawnSync("node", args, {
    stdio: "inherit",
    shell: process.platform === "win32"
  });

  if (result.status === 0) {
    return EXIT_CODE.PASS;
  }
  if (result.status === 2) {
    return EXIT_CODE.FAIL;
  }
  return EXIT_CODE.EXCEPTION;
}

module.exports = { runOracleCompare };
