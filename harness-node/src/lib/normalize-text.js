function stripUtf8Bom(text) {
  if (text.charCodeAt(0) === 0xfeff) {
    return text.slice(1);
  }
  return text;
}

function normalizeLineEnding(text) {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

function normalizeTextForOracle(rawText) {
  return normalizeLineEnding(stripUtf8Bom(rawText));
}

module.exports = {
  normalizeTextForOracle
};
