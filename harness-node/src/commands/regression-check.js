const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { EXIT_CODE } = require("../lib/exit-code");

function runRegressionCheck({ kitRoot }) {
  const scriptPath = path.join(kitRoot, "harness-node", "scripts", "regression-check.mjs");
  const result = spawnSync("node", [scriptPath], {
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

module.exports = { runRegressionCheck };
