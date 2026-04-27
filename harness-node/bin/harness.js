#!/usr/bin/env node

const { runCli } = require("../src/main");

runCli(process.argv.slice(2))
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error) => {
    // 예상 밖 예외는 EXCEPTION(3)으로 수렴시킵니다.
    console.error("EXCEPTION:", error instanceof Error ? error.message : String(error));
    process.exitCode = 3;
  });
