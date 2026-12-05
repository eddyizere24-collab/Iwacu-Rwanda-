/**
 * Section 12: "Files under src/leaders may import only: other files in
 * src/leaders, react, next/*, zod, lucide-react, Node built-ins.
 * Write tests/boundary.test.ts that scans every import and fails
 * otherwise."
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LEADERS_ROOT = path.resolve(HERE, ".."); // src/leaders

const ALLOWED_BARE_SPECIFIERS = new Set(["react", "react-dom", "zod", "lucide-react"]);

function isAllowedSpecifier(specifier: string): boolean {
  if (specifier.startsWith("node:")) return true;
  if (specifier === "next" || specifier.startsWith("next/")) return true;
  if (ALLOWED_BARE_SPECIFIERS.has(specifier)) return true;
  if (specifier.startsWith("react/") || specifier.startsWith("react-dom/")) return true;
  if (specifier.startsWith(".") || specifier.startsWith("/")) return true; // relative — checked separately
  return false;
}

async function listSourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true } as never);
  const files: string[] = [];
  for (const entry of entries as unknown as Array<{ name: string; parentPath?: string; path?: string; isFile(): boolean }>) {
    if (!entry.isFile()) continue;
    if (!/\.(ts|tsx)$/.test(entry.name)) continue;
    const base = entry.parentPath ?? entry.path ?? dir;
    files.push(path.join(base, entry.name));
  }
  return files;
}

const IMPORT_RE = /\bfrom\s+["']([^"']+)["']/g;
const DYNAMIC_IMPORT_RE = /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;
const SIDE_EFFECT_IMPORT_RE = /^\s*import\s+["']([^"']+)["']/gm;

function extractSpecifiers(source: string): string[] {
  const specs: string[] = [];
  for (const re of [IMPORT_RE, DYNAMIC_IMPORT_RE, SIDE_EFFECT_IMPORT_RE]) {
    for (const match of source.matchAll(re)) {
      const spec = match[1];
      if (spec) specs.push(spec);
    }
  }
  return specs;
}

test("every file under src/leaders imports only allowed modules", async () => {
  const files = await listSourceFiles(LEADERS_ROOT);
  assert.ok(files.length > 10, "sanity check: expected to find the leaders module's source files");

  const violations: string[] = [];

  for (const file of files) {
    const source = await readFile(file, "utf8");
    const specifiers = extractSpecifiers(source);
    for (const spec of specifiers) {
      if (!isAllowedSpecifier(spec)) {
        violations.push(`${path.relative(LEADERS_ROOT, file)} imports disallowed module "${spec}"`);
        continue;
      }
      if (spec.startsWith(".") || spec.startsWith("/")) {
        const resolved = path.resolve(path.dirname(file), spec);
        const normalizedTarget = resolved.replace(/\.(js|ts|tsx)$/, "");
        const normalizedRoot = LEADERS_ROOT;
        if (!normalizedTarget.startsWith(normalizedRoot)) {
          violations.push(`${path.relative(LEADERS_ROOT, file)} imports outside src/leaders: "${spec}"`);
        }
      }
    }
  }

  assert.deepEqual(violations, [], `Module boundary violations found:\n${violations.join("\n")}`);
});
