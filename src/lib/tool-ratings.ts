import crypto from 'node:crypto';
import { getApiSigningSecret } from '@/lib/api-auth';
import { db, ensureDatabase } from '@/lib/db';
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

async function ensureToolRatingTable(): Promise<boolean> {
  try {
    await ensureDatabase();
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
  const salt = getApiSigningSecret() || 'pdfpixels-rating-v1';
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
