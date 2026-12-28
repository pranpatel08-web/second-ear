import { NextRequest, NextResponse } from 'next/server';
import type { LedgerEntry, PassStatus } from '@/lib/qa/types';

/**
 * De-identified audit ledger backed by the Amplify Gen 3 Postgres backend.
 *
 * When the app is deployed with a backend, Amplify injects
 * AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY. Without them
 * (local dev, or a website-only deploy) every route reports configured:false
 * and the workbench simply hides the ledger panel.
 */

function backendConfig(): { url: string; key: string } | null {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  if (!url.startsWith('https://')) return null;
  return { url: url.replace(/\/+$/, ''), key };
}

const SELECT_FIELDS =
  'select=id,encounter_code,specialty,interpreter_label,overall_score,pass_status,critical_count,major_count,minor_count,sha256_receipt,engine,created_at';

const PASS_STATUSES: PassStatus[] = [
  'CERTIFIED_PASS',
  'COACHING_REQUIRED',
  'CRITICAL_SAFETY_FAIL',
];

export async function GET() {
  const cfg = backendConfig();
  if (!cfg) {
    return NextResponse.json({ configured: false, entries: [] });
  }

  try {
    const res = await fetch(
      `${cfg.url}/rest/audit_ledger?${SELECT_FIELDS}&order=created_at.desc&limit=10`,
      {
        headers: { apikey: cfg.key },
        cache: 'no-store',
      },
    );

    if (!res.ok) {
      return NextResponse.json({
        configured: true,
        entries: [],
        note: `Ledger answered HTTP ${res.status}.`,
      });
    }

    const rows: unknown = await res.json();
    const entries = Array.isArray(rows) ? (rows as LedgerEntry[]) : [];
    return NextResponse.json({ configured: true, entries });
  } catch {
    return NextResponse.json({
      configured: true,
      entries: [],
      note: 'Ledger temporarily unreachable.',
    });
  }
}

export async function POST(req: NextRequest) {
  const cfg = backendConfig();
  if (!cfg) {
    return NextResponse.json({ configured: false, stored: false });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;

    const sha = String(body.sha256Receipt ?? '');
    if (!/^[a-f0-9]{64}$/.test(sha)) {
      return NextResponse.json(
        { configured: true, stored: false, note: 'Invalid receipt digest.' },
        { status: 400 },
      );
    }

    const clampInt = (value: unknown, min: number, max: number) =>
      Math.max(min, Math.min(max, Math.round(Number(value) || 0)));

    // Only de-identified metadata is stored — never transcript text.
    const row = {
      encounter_code: String(body.encounterCode ?? '').slice(0, 64) || 'UNKNOWN',
      specialty: String(body.specialty ?? '').slice(0, 64) || 'General clinical encounter',
      interpreter_label:
        String(body.interpreterLabel ?? '').slice(0, 64) || 'Interpreter (custom)',
      overall_score: clampInt(body.overallScore, 0, 100),
      pass_status: PASS_STATUSES.includes(body.passStatus as PassStatus)
        ? (body.passStatus as PassStatus)
        : 'COACHING_REQUIRED',
      critical_count: clampInt(body.criticalCount, 0, 999),
      major_count: clampInt(body.majorCount, 0, 999),
      minor_count: clampInt(body.minorCount, 0, 999),
      sha256_receipt: sha,
      engine:
        body.engine === 'BEDROCK_ACTIVE' || body.engine === 'FALLBACK_AI_ACTIVE'
          ? body.engine
          : 'DETERMINISTIC_ONLY',
    };

    const res = await fetch(`${cfg.url}/rest/audit_ledger`, {
      method: 'POST',
      headers: {
        apikey: cfg.key,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
      cache: 'no-store',
    });

    return NextResponse.json({ configured: true, stored: res.ok, status: res.status });
  } catch {
    return NextResponse.json({ configured: true, stored: false });
  }
}
