import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const outDir = join(root, "dist");

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

// Publish only public HTML pages and static asset directories.
// Never copy backend files (database.db, server.py, schema.sql, netlify/, package.json).
for (const entry of readdirSync(root)) {
  if (entry.endsWith(".html")) {
    cpSync(join(root, entry), join(outDir, entry));
  }
}

for (const dir of ["css", "js"]) {
  const src = join(root, dir);
  if (existsSync(src)) {
    cpSync(src, join(outDir, dir), { recursive: true });
  }
}

console.log("[build] Built clean static publish directory at dist/");
