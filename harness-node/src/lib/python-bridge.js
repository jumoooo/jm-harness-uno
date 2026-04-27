const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { EXIT_CODE } = require("./exit-code");

function resolvePythonCommand() {
  const pythonCheck = spawnSync("python", ["--version"], { stdio: "ignore", shell: process.platform === "win32" });
  if (pythonCheck.status === 0) {
    return { command: "python", baseArgs: [] };
  }

  const pyCheck = spawnSync("py", ["-3", "--version"], { stdio: "ignore", shell: process.platform === "win32" });
  if (pyCheck.status === 0) {
    return { command: "py", baseArgs: ["-3"] };
  }

  return null;
}

function runPythonScript({ scriptRelativePath, args, kitRoot }) {
  const scriptPath = path.join(kitRoot, scriptRelativePath);
  const pythonCommand = resolvePythonCommand();
  if (!pythonCommand) {
    console.error("EXCEPTION: python 실행기를 찾지 못했습니다. (python 또는 py -3 필요)");
    return EXIT_CODE.EXCEPTION;
  }

  const result = spawnSync(pythonCommand.command, [...pythonCommand.baseArgs, scriptPath, ...args], {
    stdio: "inherit",
    shell: process.platform === "win32"
  });

  if (typeof result.status === "number") {
    return result.status;
  }

  return EXIT_CODE.EXCEPTION;
}

module.exports = { runPythonScript };
