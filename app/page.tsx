'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CLINICAL_ENCOUNTER_PRESETS,
  type ClinicalEncounterPreset,
} from '@/lib/qa/presets';
import type {
  AuditApiResponse,
  DialogueTurn,
  EncounterQaReport,
  LedgerApiResponse,
  PassStatus,
  QaFinding,
} from '@/lib/qa/types';
import { MEDICAL_QA_RUBRIC } from '@/lib/qa/rubric';
import { extractNumericTokenSpans, extractNumericTokens } from '@/lib/qa/lexicon';
import { parseTranscriptText, serializeTurnsToText } from '@/lib/qa/parseTranscript';
import ReceiptVerifier from '@/components/ReceiptVerifier';

const STATUS_LABEL: Record<PassStatus, string> = {
  CERTIFIED_PASS: 'Certified pass',
  COACHING_REQUIRED: 'Coaching required',
  CRITICAL_SAFETY_FAIL: 'Critical safety fail',
};

function scoreStatusClasses(status: PassStatus): string {
  if (status === 'CERTIFIED_PASS') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (status === 'COACHING_REQUIRED') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  return 'bg-rose-50 text-rose-700 border-rose-200';
}

function severityChipClasses(severity: QaFinding['severity']): string {
  if (severity === 'CRITICAL') return 'bg-rose-600 text-white';
  if (severity === 'MAJOR') return 'bg-amber-500 text-white';
  return 'bg-slate-500 text-white';
}

/** Circular 0–100 score dial. */
function ScoreDial({ score, status }: { score: number; status: PassStatus }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score));
  const color =
    status === 'CERTIFIED_PASS' ? '#059669' : status === 'COACHING_REQUIRED' ? '#d97706' : '#e11d48';

  return (
    <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0" role="img" aria-label={`Score ${score} out of 100`}>
      <circle cx="50" cy="50" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="8" />
      <circle
        cx="50"
        cy="50"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
        transform="rotate(-90 50 50)"
      />
      <text x="50" y="53" textAnchor="middle" fill="#0f172a" style={{ fontSize: 26, fontWeight: 800 }}>
        {score}
      </text>
      <text x="50" y="68" textAnchor="middle" fill="#94a3b8" style={{ fontSize: 10, fontWeight: 600 }}>
        / 100
      </text>
    </svg>
  );
}

/** Renders `text` with the given numeric tokens marked. */
function HighlightedText({ text, tokensToMark }: { text: string; tokensToMark: Set<string> }) {
  const spans = extractNumericTokenSpans(text);
  if (spans.length === 0 || tokensToMark.size === 0) return <>{text}</>;

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  spans.forEach((span, i) => {
    if (!tokensToMark.has(span.token)) return;
    if (span.start > cursor) parts.push(text.slice(cursor, span.start));
    parts.push(
      <mark key={i} className="rounded bg-rose-200 px-0.5 font-semibold text-rose-900">
        {text.slice(span.start, span.end)}
      </mark>,
    );
    cursor = span.end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}

function TurnCard({ turn, findings }: { turn: DialogueTurn; findings: QaFinding[] }) {
  const hasCritical = findings.some((f) => f.severity === 'CRITICAL');
  const hasError = findings.length > 0;

  const cardStyle = hasCritical
    ? 'border-rose-300 bg-rose-50/40'
    : hasError
      ? 'border-amber-300 bg-amber-50/30'
      : 'border-slate-200 bg-slate-50/40';

  const hasNumericFinding = findings.some((f) => f.category === 'DOSAGE_OR_NUMERIC_MISMATCH');
  const { missingFromTarget, extraInTarget } = useMemo(() => {
    const src = extractNumericTokens(turn.sourceText);
    const tgt = extractNumericTokens(turn.interpretedText);
    return {
      missingFromTarget: new Set(src.filter((t) => !tgt.includes(t))),
      extraInTarget: new Set(tgt.filter((t) => !src.includes(t))),
    };
  }, [turn.sourceText, turn.interpretedText]);

  return (
    <div className={`rounded-xl border p-4 ${cardStyle}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold text-slate-900">Turn {turn.turnIndex}</span>
        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-500 ring-1 ring-slate-200">
          {turn.timestamp}
        </span>
        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-600">
          {turn.speakerRole}
        </span>

        <span className="ml-auto">
          {hasError ? (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
              {findings.length} {findings.length === 1 ? 'variance' : 'variances'} flagged
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              ✓ Verified accurate
            </span>
          )}
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Original utterance · source
          </div>
          <p className="mt-1 text-sm leading-relaxed text-slate-800">
            <HighlightedText
              text={turn.sourceText}
              tokensToMark={hasNumericFinding ? missingFromTarget : new Set<string>()}
            />
          </p>
        </div>
        <div
          className={`rounded-lg border p-3 ${
            hasError ? 'border-rose-300 bg-white' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Interpreter rendering · target
          </div>
          <p className="mt-1 text-sm leading-relaxed text-slate-800">
            <HighlightedText
              text={turn.interpretedText}
              tokensToMark={hasNumericFinding ? extraInTarget : new Set<string>()}
            />
          </p>
        </div>
      </div>

      {findings.length > 0 && (
        <div className="mt-3 space-y-2">
          {findings.map((finding) => {
            const rule = MEDICAL_QA_RUBRIC[finding.category];
            return (
              <div
                key={finding.findingId}
                className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${severityChipClasses(
                      finding.severity,
                    )}`}
                  >
                    {finding.severity} −{finding.pointDeduction} pts
                  </span>
                  <span className="text-xs font-bold text-slate-900">{rule.label}</span>
                  <span className="ml-auto font-mono text-[10px] uppercase tracking-wide text-slate-400">
                    {finding.detectionSource === 'DETERMINISTIC_RULE'
                      ? 'Deterministic rule'
                      : 'Bedrock semantic'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {finding.detectedEvidence}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  <span className="font-semibold text-slate-700">Coaching:</span>{' '}
                  {finding.coachingNote}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">{rule.ncihcStandardRef}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SecondEarWorkbench() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    CLINICAL_ENCOUNTER_PRESETS[0].encounterId,
  );
  const [turns, setTurns] = useState<DialogueTurn[]>(CLINICAL_ENCOUNTER_PRESETS[0].turns);
  const [encounterId, setEncounterId] = useState<string>(CLINICAL_ENCOUNTER_PRESETS[0].encounterId);
  const [specialty, setSpecialty] = useState<string>(CLINICAL_ENCOUNTER_PRESETS[0].specialty);
  const [interpreterLabel, setInterpreterLabel] = useState<string>(
    CLINICAL_ENCOUNTER_PRESETS[0].interpreterLabel,
  );

  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [auditResult, setAuditResult] = useState<AuditApiResponse | null>(null);

  const [ledger, setLedger] = useState<LedgerApiResponse | null>(null);

  const requestSeq = useRef(0);

  const fetchLedger = useCallback(async () => {
    try {
      const res = await fetch('/api/ledger', { cache: 'no-store' });
      if (res.ok) setLedger((await res.json()) as LedgerApiResponse);
    } catch {
      /* ledger is optional */
    }
  }, []);

  const runAudit = useCallback(
    async (payload: {
      encounterId: string;
      specialty: string;
      interpreterLabel: string;
      turns: DialogueTurn[];
    }) => {
      const seq = ++requestSeq.current;
      setLoading(true);
      setApiError(null);
      setAuditResult(null);

      try {
        const res = await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, enableSemanticAi: true }),
        });

        const data = (await res.json().catch(() => null)) as
          | AuditApiResponse
          | { error?: string }
          | null;

        if (seq !== requestSeq.current) return;

        if (!res.ok || !data || !('report' in data)) {
          throw new Error(
            (data && 'error' in data && data.error) || `Audit request failed (${res.status}).`,
          );
        }

        setAuditResult(data);

        // Record de-identified metadata in the Amplify backend ledger (if connected).
        fetch('/api/ledger', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            encounterCode: data.report.encounterId,
            specialty: data.report.specialty,
            interpreterLabel: data.report.interpreterLabel,
            overallScore: data.report.overallScore,
            passStatus: data.report.passStatus,
            criticalCount: data.report.criticalCount,
            majorCount: data.report.majorCount,
            minorCount: data.report.minorCount,
            sha256Receipt: data.report.sha256Receipt,
            engine: data.meta.aiEngineStatus,
          }),
        })
          .then((r) => r.json().catch(() => null))
          .then((j) => {
            if (j && (j as { stored?: boolean }).stored) fetchLedger();
          })
          .catch(() => undefined);
      } catch (err) {
        if (seq !== requestSeq.current) return;
        setApiError(err instanceof Error ? err.message : 'Unable to complete QA audit.');
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [fetchLedger],
  );

  const handleSelectPreset = useCallback(
    (preset: ClinicalEncounterPreset) => {
      setIsCustomMode(false);
      setCustomError(null);
      setSelectedPresetId(preset.encounterId);
      setEncounterId(preset.encounterId);
      setSpecialty(preset.specialty);
      setInterpreterLabel(preset.interpreterLabel);
      setTurns(preset.turns);
      void runAudit({
        encounterId: preset.encounterId,
        specialty: preset.specialty,
        interpreterLabel: preset.interpreterLabel,
        turns: preset.turns,
      });
    },
    [runAudit],
  );

  // Run the first preset automatically on load so judges see a live scorecard immediately.
  useEffect(() => {
    const initial = CLINICAL_ENCOUNTER_PRESETS[0];
    const timer = window.setTimeout(() => {
      void runAudit({
        encounterId: initial.encounterId,
        specialty: initial.specialty,
        interpreterLabel: initial.interpreterLabel,
        turns: initial.turns,
      });
      void fetchLedger();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [runAudit, fetchLedger]);

  const handleOpenCustom = () => {
    if (!isCustomMode) {
      setCustomText(serializeTurnsToText(auditResult?.turns ?? turns));
      setCustomError(null);
      // If the labels still belong to a preset, switch to neutral custom labels.
      if (CLINICAL_ENCOUNTER_PRESETS.some((p) => p.encounterId === encounterId)) {
        setEncounterId('ENC-CUSTOM-001');
        setSpecialty('Custom clinical encounter');
        setInterpreterLabel('Interpreter (custom)');
      }
    }
    setIsCustomMode(!isCustomMode);
  };

  const handleRunCustom = () => {
    setCustomError(null);
    try {
      const parsed = parseTranscriptText(customText);
      const totalChars = parsed.reduce(
        (sum, t) => sum + t.sourceText.length + t.interpretedText.length,
        0,
      );
      if (totalChars > 12000) {
        setCustomError(
          `Transcript is too long (${totalChars} characters). Maximum is 12,000 characters across all turns.`,
        );
        return;
      }
      setSelectedPresetId('');
      setTurns(parsed);
      void runAudit({
        encounterId: (encounterId || '').trim() || 'ENC-CUSTOM-001',
        specialty: (specialty || '').trim() || 'Custom clinical encounter',
        interpreterLabel: (interpreterLabel || '').trim() || 'Interpreter (custom)',
        turns: parsed,
      });
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'Could not parse the transcript.');
    }
  };

  const report: EncounterQaReport | null = auditResult?.report ?? null;
  const displayTurns: DialogueTurn[] = auditResult?.turns ?? turns;

  const findingsByTurn = useMemo(() => {
    const map = new Map<number, QaFinding[]>();
    for (const f of report?.findings ?? []) {
      const list = map.get(f.turnIndex) ?? [];
      list.push(f);
      map.set(f.turnIndex, list);
    }
    return map;
  }, [report]);

  const topCoaching = useMemo(() => {
    if (!report) return [];
    return [...report.findings]
      .sort((a, b) => b.pointDeduction - a.pointDeduction)
      .slice(0, 3);
  }, [report]);

  const handleDownloadReport = () => {
    if (!auditResult) return;
    const blob = new Blob([JSON.stringify(auditResult, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `second-ear-${auditResult.report.encounterId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const engineActive = auditResult?.meta.aiEngineStatus === 'BEDROCK_ACTIVE';
  const fallbackActive = auditResult?.meta.aiEngineStatus === 'FALLBACK_AI_ACTIVE';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 font-bold text-sky-400">
              2E
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">Second Ear</h1>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">
                  #social-good · Clinical patient safety QA
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Deterministic bilingual medical-interpreting auditor · NCIHC rubric + SHA-256
                receipts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              In-memory · zero PHI stored
            </span>
            {auditResult?.meta && (
              <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] text-slate-700">
                {engineActive
                  ? `Hybrid: rules + Bedrock (${auditResult.meta.modelId})`
                  : fallbackActive
                    ? `Hybrid: rules + fallback AI (${auditResult.meta.modelId})`
                    : 'Deterministic rule engine'}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* How it works */}
        <section className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="font-mono text-[11px] font-bold text-sky-600">01</div>
            <h2 className="mt-1 text-sm font-bold text-slate-900">Deterministic guardrails</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Exact numeric, unit, allergy and dosing-schedule checks across English ↔ Spanish
              turns. No model involved — same input, same findings.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="font-mono text-[11px] font-bold text-sky-600">02</div>
            <h2 className="mt-1 text-sm font-bold text-slate-900">Bedrock semantic alignment</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Amazon Nova Lite at temperature 0 reviews each turn for clinical meaning drift,
              negation flips and interpreter role-boundary issues.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="font-mono text-[11px] font-bold text-sky-600">03</div>
            <h2 className="mt-1 text-sm font-bold text-slate-900">NCIHC score + sealed receipt</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              A weighted rubric produces a 0–100 score. The report is sealed with a SHA-256 digest
              anyone can re-verify in the browser.
            </p>
          </div>
        </section>

        {/* Step 1 — Presets */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                1 · Choose a synthetic encounter (one-click test)
              </h2>
              <p className="text-xs text-slate-500">
                Click any scenario to run side-by-side EN ↔ ES alignment and seal a SHA-256 QA
                receipt.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenCustom}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {isCustomMode ? 'Hide custom transcript' : 'Paste custom transcript'}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {CLINICAL_ENCOUNTER_PRESETS.map((preset) => {
              const isSelected = !isCustomMode && selectedPresetId === preset.encounterId;
              const isClean =
                preset.encounterId === 'ENC-CARD-003' || preset.encounterId === 'ENC-GER-004';

              return (
                <button
                  key={preset.encounterId}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-sky-600 bg-sky-50/40 ring-2 ring-sky-600/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {preset.encounterId}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isClean ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {preset.shortBadge}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-slate-900">{preset.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {preset.expectedOutcomeSummary}
                    </p>
                  </div>
                  <div className="mt-3 border-t border-slate-100 pt-2 text-[11px] font-medium text-slate-500">
                    {preset.specialty} · {preset.interpreterLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {isCustomMode && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="custom-encounter-id" className="block text-xs font-semibold text-slate-700">
                    Encounter ID
                  </label>
                  <input
                    id="custom-encounter-id"
                    type="text"
                    maxLength={64}
                    value={encounterId}
                    onChange={(e) => setEncounterId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="custom-specialty" className="block text-xs font-semibold text-slate-700">
                    Clinical specialty
                  </label>
                  <input
                    id="custom-specialty"
                    type="text"
                    maxLength={64}
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="custom-interpreter" className="block text-xs font-semibold text-slate-700">
                    Interpreter label
                  </label>
                  <input
                    id="custom-interpreter"
                    type="text"
                    maxLength={64}
                    value={interpreterLabel}
                    onChange={(e) => setInterpreterLabel(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <label htmlFor="custom-transcript" className="mt-3 block text-xs font-semibold text-slate-700">
                Transcript — two lines per turn: what was said (EN: or ES:), then the interpreter&apos;s
                rendering. Blank line between turns; [00:14] timestamps optional.
              </label>
              <textarea
                id="custom-transcript"
                rows={10}
                maxLength={12000}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                spellCheck={false}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs leading-relaxed text-slate-800"
              />

              {customError && (
                <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {customError}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleRunCustom}
                  disabled={loading}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
                >
                  {loading ? 'Auditing…' : 'Run custom QA audit'}
                </button>
                <span className="text-[11px] text-slate-500">
                  A JSON array of {'{ sourceText, interpretedText }'} objects also works.
                </span>
              </div>
            </div>
          )}
        </section>

        {apiError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            Error: {apiError}
          </div>
        )}

        {/* Steps 2 & 3 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: bilingual timeline */}
          <section className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                2 · Bilingual encounter alignment (source ↔ target)
              </h2>
              <span className="text-xs text-slate-500">
                {auditResult
                  ? `${auditResult.report.specialty} · ${auditResult.report.interpreterLabel}`
                  : `${specialty} · ${interpreterLabel}`}
              </span>
            </div>

            {loading && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                Auditing encounter — running deterministic guardrails, then Bedrock semantic
                alignment…
              </div>
            )}

            {displayTurns.map((turn) => (
              <TurnCard
                key={turn.turnIndex}
                turn={turn}
                findings={findingsByTurn.get(turn.turnIndex) ?? []}
              />
            ))}
          </section>

          {/* Right: scorecard + receipt + ledger */}
          <aside className="space-y-4 lg:col-span-5">
            {report ? (
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                      3 · Clinical QA scorecard
                    </h2>
                    <p className="font-mono text-[11px] text-slate-500">
                      Encounter {report.encounterId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Download JSON
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-5">
                  <ScoreDial score={report.overallScore} status={report.passStatus} />
                  <div>
                    <span
                      className={`inline-block rounded-full border px-3 py-1 text-xs font-bold ${scoreStatusClasses(
                        report.passStatus,
                      )}`}
                    >
                      {STATUS_LABEL[report.passStatus]}
                    </span>
                    <p className="mt-2 text-xs text-slate-500">
                      {report.specialty} · {report.interpreterLabel}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Evaluated {new Date(report.evaluatedAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg border border-rose-100 bg-rose-50/60 p-2">
                    <div className="text-xl font-extrabold text-rose-700">{report.criticalCount}</div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-rose-600">
                      Critical
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-100 bg-amber-50/60 p-2">
                    <div className="text-xl font-extrabold text-amber-700">{report.majorCount}</div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-600">
                      Major
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <div className="text-xl font-extrabold text-slate-700">{report.minorCount}</div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Minor
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  {report.findings.length === 0
                    ? 'Zero clinical variances detected. All medication dosages, frequencies, allergies and clinical instructions were preserved accurately.'
                    : `${report.findings.length} clinical finding(s) deducted ${
                        100 - report.overallScore
                      } points under the NCIHC accuracy and patient-safety rubric.`}
                </p>

                {topCoaching.length > 0 && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Top coaching actions
                    </div>
                    <ul className="mt-1.5 space-y-1.5">
                      {topCoaching.map((f) => (
                        <li key={f.findingId} className="text-xs leading-relaxed text-slate-700">
                          <span className="font-semibold">Turn {f.turnIndex}:</span> {f.coachingNote}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {auditResult?.meta.aiFallbackNote && (
                  <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                    {auditResult.meta.aiFallbackNote}
                  </p>
                )}
              </section>
            ) : (
              <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">
                {loading ? 'Sealing QA scorecard…' : 'Run an audit to see the QA scorecard.'}
              </section>
            )}

            {report && auditResult && (
              <ReceiptVerifier
                key={report.sha256Receipt}
                report={report}
                turns={auditResult.turns}
              />
            )}

            {ledger?.configured && (
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  4 · Audit ledger
                </h3>
                <p className="mt-1 text-[11px] text-slate-500">
                  De-identified metadata only — encounter code, score, counts and SHA-256 digest.
                  Never transcript text.
                </p>
                {ledger.entries.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">No audits recorded yet.</p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
                          <th className="py-1 pr-2 font-semibold">Encounter</th>
                          <th className="py-1 pr-2 font-semibold">Score</th>
                          <th className="py-1 pr-2 font-semibold">Status</th>
                          <th className="py-1 font-semibold">Receipt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ledger.entries.map((entry) => (
                          <tr key={entry.id} className="border-b border-slate-100">
                            <td className="py-1.5 pr-2 font-mono">{entry.encounter_code}</td>
                            <td className="py-1.5 pr-2 font-semibold">{entry.overall_score}</td>
                            <td className="py-1.5 pr-2">
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                  entry.pass_status === 'CERTIFIED_PASS'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : entry.pass_status === 'COACHING_REQUIRED'
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {entry.pass_status.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="py-1.5 font-mono text-slate-500">
                              {entry.sha256_receipt.slice(0, 12)}…
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </aside>
        </div>
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-[11px] leading-relaxed text-slate-500">
          <p>
            Second Ear is a clinical quality-assurance prototype built on synthetic, de-identified
            encounters. It does not provide medical advice or replace certified human interpreters
            or clinical supervision.
          </p>
          <p className="mt-1">
            Built for the AWS Amplify Your Ideas hackathon (#social-good) · Next.js on AWS Amplify
            Gen 3 · Amazon Bedrock (Nova Lite) · Amplify backend audit ledger.
          </p>
        </div>
      </footer>
    </div>
  );
}
