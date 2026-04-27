const { EXIT_CODE } = require("../lib/exit-code");
const path = require("node:path");
const { mergeCoreAssets } = require("../lib/core-asset-merge");

async function runInstallCoreAssets({ targetRoot, dryRun, kitRoot, config }) {
  try {
    const coreAssetsRelativePath = config.core_assets_root ?? "core-assets";
    const sourceRoot = path.join(kitRoot, "harness", coreAssetsRelativePath);
    const result = await mergeCoreAssets({ sourceRoot, targetRoot, dryRun: Boolean(dryRun) });

    console.log(
      `merge: copied=${result.copied.length} skipped=${result.skippedIdentical.length} conflicts=${result.conflicts.length}`
    );
    if (!dryRun && result.reportPath) {
      console.log(`report: ${result.reportPath}`);
    }
    return EXIT_CODE.PASS;
  } catch (error) {
    console.error("EXCEPTION: install-core-assets failed", error instanceof Error ? error.message : String(error));
    return EXIT_CODE.EXCEPTION;
  }
}

module.exports = { runInstallCoreAssets };
