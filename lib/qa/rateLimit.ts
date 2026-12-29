import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';

/**
 * Per-visitor rate limit for the Amazon Bedrock semantic check.
 *
 * The public demo URL is open to anyone, so the AI route is gated with a
 * best-effort per-IP hourly limit stored in the Amplify Gen 3 Postgres backend
 * (table `ai_rate_limit`, see migrations/). Only a salted SHA-256 hash of the
 * client address is stored — no raw IP, no transcript, nothing personal.
 *
 * When the backend is not configured (local dev) or temporarily unreachable
 * the check fails open: the deterministic guardrails still run and the app
 * stays usable.
 */

export const AI_HOURLY_LIMIT = 10;

function backend(): { url: string; key: string } | null {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key || !url.startsWith('https://')) return null;
  return { url: url.replace(/\/+$/, ''), key };
}

/** Salted, truncated SHA-256 of the visitor's IP address (never stored raw). */
export function clientIpHash(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for') ?? '';
  const ip =
    forwarded.split(',')[0].trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'unknown';
  const salt = process.env.RATE_LIMIT_SALT || 'second-ear-ai-v1';
  return crypto
    .createHash('sha256')
    .update(`${salt}|${ip}`)
    .digest('hex')
    .slice(0, 32);
}

export type AiSlot = 'allowed' | 'limited' | 'unconfigured' | 'error';

/**
 * Counts this visitor's AI calls in the last hour and, when under the limit,
 * records a new one. Returns 'limited' when the hourly budget is spent.
 */
export async function reserveAiSlot(req: NextRequest): Promise<AiSlot> {
  const cfg = backend();
  if (!cfg) return 'unconfigured';

  const hash = clientIpHash(req);
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();

  try {
    const countRes = await fetch(
      `${cfg.url}/rest/ai_rate_limit?client_hash=eq.${hash}&created_at=gte.${encodeURIComponent(
        since,
      )}&select=id&limit=${AI_HOURLY_LIMIT}`,
      { headers: { apikey: cfg.key }, cache: 'no-store' },
    );
    if (!countRes.ok) return 'error';

    const rows: unknown = await countRes.json();
    if (Array.isArray(rows) && rows.length >= AI_HOURLY_LIMIT) return 'limited';

    const insertRes = await fetch(`${cfg.url}/rest/ai_rate_limit`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ client_hash: hash }),
      cache: 'no-store',
    });
    return insertRes.ok ? 'allowed' : 'error';
  } catch {
    return 'error';
  }
}
