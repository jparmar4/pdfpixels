import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_RELATIVE_DB = './dev.db';

function findProjectRoot(startDir = process.cwd()): string {
  let dir = startDir;
  for (let i = 0; i < 8; i += 1) {
    if (fs.existsSync(path.join(dir, 'prisma', 'schema.prisma'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return startDir;
}

function schemaDir(): string {
  return path.join(findProjectRoot(), 'prisma');
}

function toSqliteUrl(absPath: string): string {
  return `file:${absPath.replace(/\\/g, '/')}`;
}

function filePathFromUrl(rawUrl: string): string | null {
  if (!rawUrl.startsWith('file:')) return null;
  const filePart = rawUrl.slice('file:'.length).split('?')[0];
  if (!filePart || filePart === ':memory:') return null;
  if (path.isAbsolute(filePart) || /^[A-Za-z]:[\\/]/.test(filePart)) {
    return filePart;
  }
  // Prisma resolves relative SQLite paths from the schema directory.
  return path.resolve(schemaDir(), filePart);
}

function canUseDatabaseFile(absPath: string): boolean {
  try {
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    if (!fs.existsSync(absPath)) {
      fs.closeSync(fs.openSync(absPath, 'a'));
    }
    fs.accessSync(absPath, fs.constants.R_OK | fs.constants.W_OK);
    fs.accessSync(path.dirname(absPath), fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function fallbackDatabasePath(): string {
  const preferred = [
    path.join(schemaDir(), 'dev.db'),
    path.join(findProjectRoot(), 'db', 'custom.db'),
    path.join(os.tmpdir(), 'pdfpixels', 'custom.db'),
  ];
  for (const candidate of preferred) {
    if (canUseDatabaseFile(candidate)) return candidate;
  }
  return preferred[preferred.length - 1];
}

/**
 * Point Prisma at a SQLite file it can actually open.
 * Relative URLs are resolved from prisma/, matching Prisma's own rule.
 * Hostinger currently ships with no DATABASE_URL, so production must not
 * fall back to file:./db/custom.db — Prisma looks for prisma/db/custom.db.
 */
export function ensureSqliteDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL?.trim();
  if (configured && !configured.startsWith('file:')) {
    return configured;
  }

  const requested = configured || `file:${DEFAULT_RELATIVE_DB}`;
  const resolved = filePathFromUrl(requested);
  const absPath = resolved && canUseDatabaseFile(resolved) ? resolved : fallbackDatabasePath();
  const url = toSqliteUrl(absPath);
  process.env.DATABASE_URL = url;
  return url;
}

export function sqliteDatabaseDirectory(): string {
  const url = process.env.DATABASE_URL?.trim() || ensureSqliteDatabaseUrl();
  const absPath = filePathFromUrl(url);
  return absPath ? path.dirname(absPath) : schemaDir();
}
