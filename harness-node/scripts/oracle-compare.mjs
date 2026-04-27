#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { normalizeTextForOracle } = require("../src/lib/normalize-text");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const fixtureRoot = path.join(repoRoot, "test", "fixtures", "oracle");

const SCENARIOS = ["clean", "custom", "conflict"];

function parseArgs(argv) {
  const options = {
    scenario: "",
    all: false,
    mode: "both",
    left: "",
    right: ""
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--scenario" && index + 1 < argv.length) {
      options.scenario = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--all") {
      options.all = true;
      continue;
    }
    if (token === "--mode" && index + 1 < argv.length) {
      options.mode = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--left" && index + 1 < argv.length) {
      options.left = argv[index + 1];
      index += 1;
      continue;
    }
    if (token === "--right" && index + 1 < argv.length) {
      options.right = argv[index + 1];
      index += 1;
    }
  }

  return options;
}

async function walkFiles(rootDir) {
  const output = [];
  async function walk(currentDir) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        output.push(fullPath);
      }
    }
  }
  await walk(rootDir);
  return output;
}

async function ensureDir(dirPath) {
  try {
    const stats = await fs.stat(dirPath);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

async function compareDirs({ leftDir, rightDir, mode }) {
  const leftFiles = await walkFiles(leftDir);
  const rightFiles = await walkFiles(rightDir);

  const leftRel = new Set(leftFiles.map((file) => path.relative(leftDir, file)));
  const rightRel = new Set(rightFiles.map((file) => path.relative(rightDir, file)));
  const merged = new Set([...leftRel, ...rightRel]);

  const missingLeft = [];
  const missingRight = [];
  const normalizedDiffs = [];
  const rawDiffs = [];

  for (const relativePath of [...merged].sort()) {
    const leftHas = leftRel.has(relativePath);
    const rightHas = rightRel.has(relativePath);
    if (!leftHas) {
      missingLeft.push(relativePath);
      continue;
    }
    if (!rightHas) {
      missingRight.push(relativePath);
      continue;
    }

    const [leftRaw, rightRaw] = await Promise.all([
      fs.readFile(path.join(leftDir, relativePath), "utf8"),
      fs.readFile(path.join(rightDir, relativePath), "utf8")
    ]);

    if (mode === "raw" || mode === "both") {
      if (leftRaw !== rightRaw) {
        rawDiffs.push(relativePath);
      }
    }
    if (mode === "normalized" || mode === "both") {
      const leftNormalized = normalizeTextForOracle(leftRaw);
      const rightNormalized = normalizeTextForOracle(rightRaw);
      if (leftNormalized !== rightNormalized) {
        normalizedDiffs.push(relativePath);
      }
    }
  }

  return { missingLeft, missingRight, normalizedDiffs, rawDiffs };
}

function printResult({ label, result, mode }) {
  console.log(`\n[oracle] scenario=${label} mode=${mode}`);
  console.log(`- missing_left: ${result.missingLeft.length}`);
  console.log(`- missing_right: ${result.missingRight.length}`);
  console.log(`- normalized_diffs: ${result.normalizedDiffs.length}`);
  console.log(`- raw_diffs: ${result.rawDiffs.length}`);
}

function hasFailure({ result, mode }) {
  if (result.missingLeft.length > 0 || result.missingRight.length > 0) {
    return true;
  }
  if (mode === "normalized") {
    return result.normalizedDiffs.length > 0;
  }
  if (mode === "raw") {
    return result.rawDiffs.length > 0;
  }
  return result.normalizedDiffs.length > 0 || result.rawDiffs.length > 0;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const mode = args.mode;
  if (!["normalized", "raw", "both"].includes(mode)) {
    console.error("FAIL: --mode는 normalized|raw|both 중 하나여야 합니다.");
    return 2;
  }

  if (args.left || args.right) {
    if (!args.left || !args.right) {
      console.error("FAIL: --left, --right는 함께 지정해야 합니다.");
      return 2;
    }
    const [leftOk, rightOk] = await Promise.all([ensureDir(args.left), ensureDir(args.right)]);
    if (!leftOk || !rightOk) {
      console.error("FAIL: 비교 디렉터리가 존재하지 않습니다.");
      return 2;
    }
    const result = await compareDirs({ leftDir: args.left, rightDir: args.right, mode });
    printResult({ label: "custom-input", result, mode });
    return hasFailure({ result, mode }) ? 2 : 0;
  }

  const scenarios = args.all ? SCENARIOS : [args.scenario];
  if (scenarios.length === 1 && !scenarios[0]) {
    console.error("FAIL: --scenario <clean|custom|conflict> 또는 --all이 필요합니다.");
    return 2;
  }

  let failed = false;
  for (const scenario of scenarios) {
    if (!SCENARIOS.includes(scenario)) {
      console.error(`FAIL: 지원하지 않는 scenario입니다. (${scenario})`);
      return 2;
    }

    const leftDir = path.join(fixtureRoot, scenario, "python");
    const rightDir = path.join(fixtureRoot, scenario, "node");
    const [leftOk, rightOk] = await Promise.all([ensureDir(leftDir), ensureDir(rightDir)]);
    if (!leftOk || !rightOk) {
      console.error(`FAIL: fixture가 없습니다. (${scenario})`);
      return 2;
    }

    const result = await compareDirs({ leftDir, rightDir, mode });
    printResult({ label: scenario, result, mode });
    if (hasFailure({ result, mode })) {
      failed = true;
    }
  }

  return failed ? 2 : 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error("EXCEPTION:", error instanceof Error ? error.message : String(error));
    process.exitCode = 3;
  });
