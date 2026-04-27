const fs = require("node:fs/promises");
const path = require("node:path");

async function ensureAdapterCompatible({ config, adapterKey }) {
  const adapterConfig = config.adapters?.[adapterKey];
  if (!adapterConfig) {
    throw new Error(`harness-config에 adapters.${adapterKey} 정의가 없습니다.`);
  }

  const currentSchemaVersion = config.schema_version;
  const compatibleSchemaVersions = Array.isArray(adapterConfig.compatible_schema_versions)
    ? adapterConfig.compatible_schema_versions
    : [];

  if (!compatibleSchemaVersions.includes(currentSchemaVersion)) {
    throw new Error(
      `스키마 호환 불가 (${adapterKey}): 현재=${currentSchemaVersion}, 허용=${JSON.stringify(compatibleSchemaVersions)}`
    );
  }

  return adapterConfig;
}

async function writeJson(targetPath, data) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, JSON.stringify(data, null, 2), "utf8");
}

module.exports = { ensureAdapterCompatible, writeJson };
