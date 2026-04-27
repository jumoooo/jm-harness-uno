const { EXIT_CODE } = require("../lib/exit-code");
const fs = require("node:fs/promises");
const path = require("node:path");
const { ensureAdapterCompatible, writeJson } = require("../lib/adapter-compat");

async function runCursorAdapter({ targetRoot, config }) {
  const cursorConfig = await ensureAdapterCompatible({ config, adapterKey: "cursor" });
  const manifestRelativePath =
    cursorConfig.manifest_relative ?? ".harness-kit/adapters/cursor-manifest.json";
  const manifestPath = path.join(targetRoot, manifestRelativePath);

  await writeJson(manifestPath, {
    adapter: "cursor",
    schema_version: config.schema_version,
    kit_version: config.kit_version,
    generated_at_utc: new Date().toISOString(),
    notes: "프로젝트 로컬 규칙은 core-assets로 병합됨. 전역 Cursor 설정은 수정하지 않음."
  });
  console.log(`OK: ${manifestPath}`);
}

async function runClaudeDesktopAdapter({ targetRoot, config }) {
  const claudeDesktopConfig = await ensureAdapterCompatible({ config, adapterKey: "claude_desktop" });
  const outputDirectory = path.join(
    targetRoot,
    claudeDesktopConfig.output_dir ?? ".harness-kit/claude-desktop"
  );
  await fs.mkdir(outputDirectory, { recursive: true });

  const manualApplyPath = path.join(outputDirectory, "MANUAL_APPLY.md");
  const manualGuideContent = [
    "# Claude Desktop — 수동 적용 가이드 (자동 전역 수정 없음) 🧭",
    "",
    "1. Claude Desktop 앱을 연 뒤 **설정 > 개발자/Developer** 경로에서 프로젝트별 지침을 확인하세요.",
    "2. 아래 `settings.fragment.json`은 **참고용 스니펫**입니다. 사용자 OS의 실제 Claude 설정 파일에 **직접 병합**해야 합니다.",
    "3. 팀 정책: 전역 파일 자동 덮어쓰기는 하네스 킷에서 **수행하지 않습니다** (충돌·오염 방지).",
    "",
    "⚠️ 백업 후 편집하세요.",
    ""
  ].join("\n");

  await fs.writeFile(manualApplyPath, manualGuideContent, "utf8");
  await writeJson(path.join(outputDirectory, "settings.fragment.json"), {
    _comment: "예시 조각 — 실제 전역 설정에 수동 병합",
    mcpServers: {}
  });
  console.log(`OK: ${manualApplyPath}`);
}

async function runSystemPromptAdapter({ targetRoot, config }) {
  const systemPromptConfig = await ensureAdapterCompatible({ config, adapterKey: "system_prompt" });
  const outputRelativePath =
    systemPromptConfig.output_file ?? ".harness-kit/system-prompt/GENERIC_SYSTEM_PROMPT.md";
  const outputPath = path.join(targetRoot, outputRelativePath);
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const promptContent = [
    "# Generic system prompt (project-local) 🤖",
    "",
    "- You follow repository docs and integration gate evidence.",
    "- Do not edit global IDE settings without explicit user approval.",
    ""
  ].join("\n");
  await fs.writeFile(outputPath, promptContent, "utf8");
  console.log(`OK: ${outputPath}`);
}

async function runApplyAdapters({ targetRoot, config }) {
  try {
    // 어댑터는 순차 적용해서 중간 실패 시 즉시 중단합니다.
    await runCursorAdapter({ targetRoot, config });
    await runClaudeDesktopAdapter({ targetRoot, config });
    await runSystemPromptAdapter({ targetRoot, config });
    return EXIT_CODE.PASS;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("스키마 호환 불가") || message.includes("정의가 없습니다")) {
      console.error(`FAIL: ${message}`);
      return EXIT_CODE.FAIL;
    }
    console.error(`EXCEPTION: ${message}`);
    return EXIT_CODE.EXCEPTION;
  }
}

module.exports = { runApplyAdapters };
