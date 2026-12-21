import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/lib/db';
import { getToolById, getToolBySlug } from '@/lib/tools-data';

export const MIN_RATINGS_FOR_SCHEMA = 5;

export const ALLOWED_ISSUE_TAGS = [
  'blurry',
  'formatting',
  'size',
  'slow',
  'other',
] as const;

export type RatingIssueTag = (typeof ALLOWED_ISSUE_TAGS)[number];

export interface ToolRatingSummary {
  toolSlug: string;
  ratingValue: number;
  ratingCount: number;
}

let ratingTableEnsured = false;

function ensureSqliteDirectory(): void {
  const rawUrl = process.env.DATABASE_URL || 'file:./db/custom.db';
  if (!rawUrl.startsWith('file:')) return;
  const rel = rawUrl.slice('file:'.length).split('?')[0];
  if (!rel || rel === ':memory:') return;
  const fullPath = path.isAbsolute(rel) ? rel : path.resolve(process.cwd(), rel);
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function ensureToolRatingTable(): Promise<boolean> {
  if (ratingTableEnsured) return true;
  try {
    ensureSqliteDirectory();
    await db.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "ToolRating" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "toolSlug" TEXT NOT NULL,
        "rating" INTEGER NOT NULL,
        "issueTag" TEXT,
        "voterHash" TEXT NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await db.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "ToolRating_toolSlug_voterHash_key"
      ON "ToolRating"("toolSlug", "voterHash");
    `);
    await db.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "ToolRating_toolSlug_idx"
      ON "ToolRating"("toolSlug");
    `);
    ratingTableEnsured = true;
    return true;
  } catch {
    return false;
  }
}

export function resolveCanonicalToolSlug(rawToolRef: string | null | undefined): string | null {
  const clean = (rawToolRef || '').trim().toLowerCase();
  if (!clean) return null;
  const found = getToolBySlug(clean) ?? getToolById(clean);
  return found ? found.slug : null;
}

export function hashVoterIdentity(ip: string, userAgent: string): string {
  const salt = process.env.API_SIGNING_SECRET?.trim() || 'pdfpixels-rating-v1';
  return crypto
    .createHash('sha256')
    .update(`${salt}:${ip}:${userAgent.slice(0, 120)}`)
    .digest('hex')
    .slice(0, 32);
}

export async function getToolRatingSummary(rawToolRef: string): Promise<ToolRatingSummary> {
  const toolSlug = resolveCanonicalToolSlug(rawToolRef) ?? rawToolRef;
  const ready = await ensureToolRatingTable();
  if (!ready) {
    return { toolSlug, ratingValue: 0, ratingCount: 0 };
  }

  try {
    const rows = await db.$queryRawUnsafe<Array<{ avgRating: number | null; totalCount: number | bigint }>>(
      `SELECT AVG("rating") as avgRating, COUNT(*) as totalCount FROM "ToolRating" WHERE "toolSlug" = ?`,
      toolSlug,
    );
    const row = rows?.[0];
    const count = row ? Number(row.totalCount || 0) : 0;
    const avg = row && row.avgRating !== null ? Math.round(Number(row.avgRating) * 10) / 10 : 0;
    return {
      toolSlug,
      ratingValue: count > 0 ? Math.min(5, Math.max(1, avg)) : 0,
      ratingCount: count,
    };
  } catch {
    return { toolSlug, ratingValue: 0, ratingCount: 0 };
  }
}

export async function submitToolRating(input: {
  toolRef: string;
  rating: number;
  issueTag?: string | null;
  voterHash: string;
}): Promise<ToolRatingSummary | null> {
  const toolSlug = resolveCanonicalToolSlug(input.toolRef);
  if (!toolSlug) return null;

  const rating = Math.round(Number(input.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return null;
  }

  const normalizedTag =
    input.issueTag && (ALLOWED_ISSUE_TAGS as readonly string[]).includes(input.issueTag)
      ? input.issueTag
      : null;

  const ready = await ensureToolRatingTable();
  if (!ready) return null;

  const id = crypto.randomUUID();
  await db.$executeRawUnsafe(
    `INSERT INTO "ToolRating" ("id", "toolSlug", "rating", "issueTag", "voterHash", "createdAt", "updatedAt")
     VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     ON CONFLICT("toolSlug", "voterHash") DO UPDATE SET
       "rating" = excluded."rating",
       "issueTag" = COALESCE(excluded."issueTag", "ToolRating"."issueTag"),
       "updatedAt" = CURRENT_TIMESTAMP`,
    id,
    toolSlug,
    rating,
    rating <= 3 ? normalizedTag : null,
    input.voterHash,
  );

  return getToolRatingSummary(toolSlug);
}
