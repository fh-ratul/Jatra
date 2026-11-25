// Windows: a lowercase drive letter in the cwd (common in VS Code terminals) makes Vitest
// load two copies of its runner and every suite fails with "reading 'config'".
// Re-launch Vitest from the canonical upper-case path. No-op on other platforms.
import { spawnSync } from "node:child_process";

const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase());
const { status } = spawnSync(
  process.execPath,
  ["node_modules/vitest/vitest.mjs", ...process.argv.slice(2)],
  { cwd, stdio: "inherit" },
);
process.exit(status ?? 1);
