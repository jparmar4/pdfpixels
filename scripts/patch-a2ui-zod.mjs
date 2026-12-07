import fs from 'node:fs';
import path from 'node:path';

const A2UI_ROOT = path.join(process.cwd(), 'node_modules', '@a2ui');
const TARGET_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.ts']);
const ZOD_IMPORT_RE = /(\bfrom\s+|require\()(['"])zod\2/g;

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, files);
    } else if (
      entry.isFile() &&
      (TARGET_EXTENSIONS.has(path.extname(entry.name)) || entry.name.endsWith('.d.ts'))
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

if (fs.existsSync(A2UI_ROOT)) {
  let patchedCount = 0;
  for (const filePath of walk(A2UI_ROOT)) {
    const original = fs.readFileSync(filePath, 'utf8');
    const updated = original.replace(ZOD_IMPORT_RE, '$1$2zod/v3$2');
    if (updated !== original) {
      fs.writeFileSync(filePath, updated, 'utf8');
      patchedCount += 1;
    }
  }
  if (patchedCount > 0) {
    const webpackCacheDir = path.join(process.cwd(), '.next', 'cache');
    if (fs.existsSync(webpackCacheDir)) {
      fs.rmSync(webpackCacheDir, { recursive: true, force: true });
    }
    console.log(`[patch-a2ui-zod] Routed ${patchedCount} @a2ui module(s) to zod/v3 compatibility subpath.`);
  }
}
