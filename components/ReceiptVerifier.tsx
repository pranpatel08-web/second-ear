'use client';

import React, { useState } from 'react';
import type { DialogueTurn, EncounterQaReport, PassStatus } from '@/lib/qa/types';
import { buildReceiptPayload } from '@/lib/qa/receipt';

async function computeSha256Hex(payload: string): Promise<string> {
  const data = new TextEncoder().encode(payload);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface ReceiptVerifierProps {
  report: EncounterQaReport;
  turns: DialogueTurn[];
}

type VerifyStatus = 'IDLE' | 'VERIFIED' | 'TAMPERED';

export default function ReceiptVerifier({ report, turns }: ReceiptVerifierProps) {
  const [status, setStatus] = useState<VerifyStatus>('IDLE');
  const [recomputedHash, setRecomputedHash] = useState<string | null>(null);
  const [tamperDetail, setTamperDetail] = useState<string | null>(null);

  // The parent remounts this component (key = report.sha256Receipt) whenever a
  // new report is sealed, so the verifier state always starts clean.

  const handleVerifyClean = async () => {
    const payload = buildReceiptPayload({
      encounterId: report.encounterId,
      interpreterLabel: report.interpreterLabel,
      specialty: report.specialty,
      turns,
      findings: report.findings,
      overallScore: report.overallScore,
      passStatus: report.passStatus,
    });
    const digest = await computeSha256Hex(payload);
    setRecomputedHash(digest);
    setTamperDetail(null);
    setStatus(digest === report.sha256Receipt ? 'VERIFIED' : 'TAMPERED');
  };

  const handleSimulateTamper = async () => {
    // Flip a failing audit to CERTIFIED_PASS (or damage a clean audit), then re-hash the edited report.
    const tamperedStatus: PassStatus =
      report.passStatus === 'CERTIFIED_PASS' ? 'CRITICAL_SAFETY_FAIL' : 'CERTIFIED_PASS';
    const tamperedScore =
      report.passStatus === 'CERTIFIED_PASS'
        ? Math.max(0, report.overallScore - 35)
        : 100;
    const tamperedFindings =
      report.findings.length > 0
        ? report.findings.map((f, idx) =>
            idx === 0 ? { ...f, severity: 'MINOR' as const, pointDeduction: 0 } : f,
          )
        : report.findings;

    const payload = buildReceiptPayload({
      encounterId: report.encounterId,
      interpreterLabel: report.interpreterLabel,
      specialty: report.specialty,
      turns,
      findings: tamperedFindings,
      overallScore: tamperedScore,
      passStatus: tamperedStatus,
    });
    const digest = await computeSha256Hex(payload);

    setRecomputedHash(digest);
    setTamperDetail(
      `Simulated edit: passStatus "${report.passStatus}" → "${tamperedStatus}", overallScore ${report.overallScore} → ${tamperedScore}.`,
    );
    setStatus('TAMPERED');
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-5 text-slate-100 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <span className="inline-block rounded bg-sky-500/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-sky-400">
            Cryptographic QA receipt
          </span>
          <h3 className="mt-1 text-base font-semibold text-white">
            Tamper-evident audit verification (SHA-256)
          </h3>
          <p className="text-xs text-slate-400">
            Re-hashes the encounter turns, findings and score in your browser to prove nothing changed after the audit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleVerifyClean}
            className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
          >
            Verify integrity
          </button>
          <button
            type="button"
            onClick={handleSimulateTamper}
            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            Simulate tamper
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-2.5 font-mono text-xs">
        <div className="rounded-lg bg-slate-900 p-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">
            Sealed receipt digest (server)
          </div>
          <div className="mt-1 break-all text-sky-300">{report.sha256Receipt}</div>
        </div>

        {recomputedHash && (
          <div className="rounded-lg bg-slate-900 p-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Recomputed digest (your browser)
            </div>
            <div
              className={`mt-1 break-all ${
                status === 'VERIFIED' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {recomputedHash}
            </div>
          </div>
        )}

        {status === 'VERIFIED' && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/50 p-3 text-emerald-300">
            <div className="font-bold">✓ VERIFIED (exit 0) — receipt authentic</div>
            <div className="mt-1 text-[11px] text-emerald-200/80">
              All {turns.length} turns, {report.findings.length} finding(s) and the score (
              {report.overallScore}/100) match the original SHA-256 seal byte-for-byte.
            </div>
          </div>
        )}

        {status === 'TAMPERED' && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 p-3 text-rose-300">
            <div className="font-bold">✕ FAIL INTEGRITY (exit 1) — receipt tampered</div>
            {tamperDetail && <div className="mt-1 text-[11px] text-rose-200">{tamperDetail}</div>}
            <div className="mt-1 text-[11px] text-rose-200/80">
              Digest mismatch detected. Audit sign-off rejected.
            </div>
          </div>
        )}

        {status === 'IDLE' && (
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-[11px] text-slate-400">
            Click <span className="text-slate-200">Verify integrity</span> to re-compute this receipt in your browser, or{' '}
            <span className="text-slate-200">Simulate tamper</span> to see an altered verdict rejected.
          </div>
        )}
      </div>
    </div>
  );
}
