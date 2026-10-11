// Worker for verify-migrations.mjs — parses the SQL files and prints a
// VERDICT: line the parent script reads. Kept separate because
// pgsql-parser's WASM teardown aborts the process on Windows, and the parent
// needs a reliable exit code.
import { parse } from "pgsql-parser";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const migrationsDir = path.join(root, "supabase", "migrations");

const targets = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => path.join("supabase", "migrations", f));

const helper = path.join("supabase", "promote_admin.sql");
if (fs.existsSync(path.join(root, helper))) targets.push(helper);

const failures = [];

for (const rel of targets) {
  const sql = fs.readFileSync(path.join(root, rel), "utf8");
  try {
    const { stmts } = await parse(sql);
    const kinds = stmts.map((s) => Object.keys(s.stmt ?? {})[0] ?? "?");
    const counts = {};
    for (const k of kinds) counts[k] = (counts[k] ?? 0) + 1;
    const summary = Object.entries(counts)
      .map(([k, v]) => `${v}x ${k}`)
      .join(", ");
    console.log(`PASS  ${rel} - ${stmts.length} statements`);
    console.log(`      ${summary}`);
  } catch (err) {
    failures.push(rel);
    console.log(`FAIL  ${rel}`);
    console.log(`      ${err?.message ?? String(err)}`);
  }
}

console.log("");
console.log(
  failures.length === 0
    ? "All migration files parse."
    : `${failures.length} file(s) failed to parse: ${failures.join(", ")}`,
);
console.log(failures.length === 0 ? "VERDICT:OK" : `VERDICT:FAILED ${failures.join(",")}`);
