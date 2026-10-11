// Parses every migration with a real Postgres parser (libpg_query) so a syntax
// error is caught here rather than halfway through running it in Supabase.
//
// pgsql-parser ships WASM whose teardown aborts on Windows (exit 0xC0000409)
// *after* the script's own process.exit. So the actual parsing runs in a child
// process and this parent decides the exit code from the captured result.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const here = path.dirname(fileURLToPath(import.meta.url));
const worker = path.join(here, "verify-migrations.worker.mjs");

const run = spawnSync(process.execPath, [worker], {
  encoding: "utf8",
  cwd: path.resolve(here, ".."),
});

const output = `${run.stdout ?? ""}${run.stderr ?? ""}`;
process.stdout.write(output);

// The worker prints a final machine-readable verdict line. Trust that over the
// child's exit code, because the WASM abort lands after the real result.
const verdict = output
  .split("\n")
  .reverse()
  .find((line) => line.startsWith("VERDICT:"));

if (!verdict) {
  console.error("\nFAIL  worker produced no verdict — it likely crashed before finishing.");
  process.exit(1);
}

const ok = verdict === "VERDICT:OK";
if (!ok && !run.status) {
  console.error(`\nFAIL  ${verdict.replace("VERDICT:", "")}`);
}
process.exit(ok ? 0 : 1);
