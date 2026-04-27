const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

async function walkFiles(rootDir) {
  const foundFiles = [];

  async function walk(currentDir) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
        continue;
      }
      if (entry.isFile()) {
        foundFiles.push(fullPath);
      }
    }
  }

  await walk(rootDir);
  return foundFiles;
}

async function fileSha256(filePath) {
  const fileBuffer = await fs.readFile(filePath);
  return crypto.createHash("sha256").update(fileBuffer).digest("hex");
}

function renderReport({ runTimestamp, copied, skippedIdentical, conflicts, incomingRoot }) {
  const reportLines = [
    `# Core asset merge report (${runTimestamp})`,
    "",
    `- copied: 새로 배치한 파일 수 = ${copied.length}`,
    `- skipped_identical: 동일 내용으로 스킵 = ${skippedIdentical.length}`,
    `- conflicts: 기존 파일과 상이(백업 + incoming 제안) = ${conflicts.length}`,
    "",
    "## Copied",
    ...copied.map((item) => `- \`${item}\``),
    "",
    "## Skipped (identical)",
    ...skippedIdentical.map((item) => `- \`${item}\``),
    "",
    "## Conflicts (backup + incoming)",
    ...conflicts.map((item) => `- \`${item}\` → incoming: \`${incomingRoot}\``),
    ""
  ];

  return `${reportLines.join("\n")}\n`;
}

async function mergeCoreAssets({ sourceRoot, targetRoot, dryRun }) {
  const runTimestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const backupRoot = path.join(targetRoot, ".harness-kit", "backups", runTimestamp);
  const incomingRoot = path.join(targetRoot, ".harness-kit", "incoming", runTimestamp);
  const reportDir = path.join(targetRoot, ".harness-kit", "reports");

  const copied = [];
  const skippedIdentical = [];
  const conflicts = [];
  const backups = [];

  const sourceFiles = await walkFiles(sourceRoot);
  for (const sourceFilePath of sourceFiles) {
    const relativePath = path.relative(sourceRoot, sourceFilePath);
    const targetFilePath = path.join(targetRoot, relativePath);
    await fs.mkdir(path.dirname(targetFilePath), { recursive: true });

    let targetExists = true;
    try {
      await fs.access(targetFilePath);
    } catch {
      targetExists = false;
    }

    if (!targetExists) {
      copied.push(relativePath);
      if (!dryRun) {
        await fs.copyFile(sourceFilePath, targetFilePath);
      }
      continue;
    }

    const [sourceHash, targetHash] = await Promise.all([
      fileSha256(sourceFilePath),
      fileSha256(targetFilePath)
    ]);

    if (sourceHash === targetHash) {
      skippedIdentical.push(relativePath);
      continue;
    }

    conflicts.push(relativePath);
    if (dryRun) {
      continue;
    }

    const backupPath = path.join(backupRoot, relativePath);
    await fs.mkdir(path.dirname(backupPath), { recursive: true });
    await fs.copyFile(targetFilePath, backupPath);
    backups.push(relativePath);

    const incomingPath = path.join(incomingRoot, relativePath);
    await fs.mkdir(path.dirname(incomingPath), { recursive: true });
    await fs.copyFile(sourceFilePath, incomingPath);
  }

  let reportPath = "";
  if (!dryRun) {
    await fs.mkdir(reportDir, { recursive: true });
    reportPath = path.join(reportDir, `merge-report-${runTimestamp}.md`);
    const reportContent = renderReport({
      runTimestamp,
      copied,
      skippedIdentical,
      conflicts,
      incomingRoot
    });
    await fs.writeFile(reportPath, reportContent, "utf8");
  }

  return { copied, skippedIdentical, conflicts, backups, reportPath };
}

module.exports = { mergeCoreAssets };
