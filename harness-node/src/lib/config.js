const fs = require("node:fs/promises");
const path = require("node:path");

const DEFAULT_CONFIG_RELATIVE_PATH = path.join("harness", "harness-config.json");

async function loadConfig(projectRoot) {
  const configPath = path.join(projectRoot, DEFAULT_CONFIG_RELATIVE_PATH);
  const rawText = await fs.readFile(configPath, "utf8");
  const parsedConfig = JSON.parse(rawText);

  if (!parsedConfig || typeof parsedConfig !== "object") {
    throw new Error("harness-config.json 형식이 올바르지 않습니다.");
  }

  return { configPath, config: parsedConfig };
}

module.exports = { loadConfig, DEFAULT_CONFIG_RELATIVE_PATH };
