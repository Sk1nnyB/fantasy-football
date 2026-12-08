// Claude Code PostToolUse hook: after Claude edits or writes a file, format it
// with Prettier and lint it with ESLint, using the project's own config.
//
// Formatting is silent. Remaining ESLint errors are printed to stderr with
// exit code 2, which Claude Code feeds straight back to Claude so it fixes
// them in the same turn instead of finding out at commit time.
//
// Reads the hook payload (JSON) from stdin. Never fails the edit for its own
// problems (missing deps, parse errors in the payload): it just exits 0.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const FORMAT_EXTENSIONS = new Set([".js", ".jsx", ".mjs", ".cjs", ".css", ".json", ".md", ".html"]);
const LINT_EXTENSIONS = new Set([".js", ".jsx", ".mjs", ".cjs"]);

async function readStdin() {
  let data = "";
  for await (const chunk of process.stdin) data += chunk;
  return data;
}

async function main() {
  const payload = JSON.parse((await readStdin()) || "{}");
  const filePath = payload.tool_input?.file_path || payload.tool_response?.filePath;
  if (!filePath) return;

  const absolute = path.resolve(filePath);
  const relative = path.relative(projectRoot, absolute);
  // Only files inside this repo, and never dependencies or build output.
  if (relative.startsWith("..") || path.isAbsolute(relative)) return;
  if (/^(node_modules|dist|coverage)[\\/]/.test(relative)) return;
  if (!existsSync(absolute)) return;

  const ext = path.extname(absolute).toLowerCase();
  if (!FORMAT_EXTENSIONS.has(ext)) return;

  const prettier = await import("prettier");
  const fileInfo = await prettier.getFileInfo(absolute, {
    ignorePath: path.join(projectRoot, ".prettierignore"),
  });
  if (!fileInfo.ignored) {
    const source = readFileSync(absolute, "utf8");
    const options = (await prettier.resolveConfig(absolute)) || {};
    const formatted = await prettier.format(source, { ...options, filepath: absolute });
    if (formatted !== source) writeFileSync(absolute, formatted);
  }

  if (!LINT_EXTENSIONS.has(ext)) return;

  const { ESLint } = await import("eslint");
  const eslint = new ESLint({ cwd: projectRoot, fix: true });
  if (await eslint.isPathIgnored(absolute)) return;
  const results = await eslint.lintFiles([absolute]);
  await ESLint.outputFixes(results);

  const problems = results.flatMap((r) => r.messages);
  if (problems.length === 0) return;

  const lines = problems.map(
    (m) =>
      `  ${relative}:${m.line ?? 0}:${m.column ?? 0}  ${m.severity === 2 ? "error" : "warning"}  ${m.message}  (${m.ruleId ?? "parse"})`,
  );
  process.stderr.write(
    `ESLint found ${problems.length} problem(s) after auto-fix. Fix them before moving on ` +
      `(the pre-commit hook rejects warnings too):\n${lines.join("\n")}\n`,
  );
  process.exit(2);
}

main().catch((error) => {
  // A broken hook must not block editing; surface it quietly.
  process.stderr.write(`format-and-lint hook skipped: ${error?.message || error}\n`);
  process.exit(0);
});
