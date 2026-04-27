#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const kitRoot = path.resolve(__dirname, "..");
const binPath = path.join(kitRoot, "bin", "harness.js");

function runHarness(args) {
  const result = spawnSync("node", [binPath, ...args], {
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  return typeof result.status === "number" ? result.status : 3;
}

async function ensureExists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const targetRoot = path.join(kitRoot, "_regression_target");
  await fs.rm(targetRoot, { recursive: true, force: true });
  await fs.mkdir(targetRoot, { recursive: true });

  const firstInit = runHarness(["init", "--target", targetRoot]);
  if (firstInit !== 0) {
    console.error("FAIL: first init failed");
    return 2;
  }

  // 사용자 커스텀 파일 보호 검증용 충돌 유도(BOM + CRLF 포함)
  const conflictPath = path.join(targetRoot, ".harness-kit", "README.txt");
  const customContent = "\ufeffCUSTOM\r\nREADME\r\n";
  await fs.mkdir(path.dirname(conflictPath), { recursive: true });
  await fs.writeFile(conflictPath, customContent, "utf8");

  const secondInstall = runHarness(["install-core-assets", "--target", targetRoot]);
  if (secondInstall !== 0) {
    console.error("FAIL: second install-core-assets failed");
    return 2;
  }

  const backupRoot = path.join(targetRoot, ".harness-kit", "backups");
  const incomingRoot = path.join(targetRoot, ".harness-kit", "incoming");
  const reportRoot = path.join(targetRoot, ".harness-kit", "reports");

  const [backupExists, incomingExists, reportExists] = await Promise.all([
    ensureExists(backupRoot),
    ensureExists(incomingRoot),
    ensureExists(reportRoot)
  ]);

  if (!backupExists || !incomingExists || !reportExists) {
    console.error("FAIL: backup/incoming/report 보호 경로가 누락되었습니다.");
    return 2;
  }

  console.log("PASS: regression check completed");
  return 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error("EXCEPTION:", error instanceof Error ? error.message : String(error));
    process.exitCode = 3;
  });
