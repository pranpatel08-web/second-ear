import crypto from 'node:crypto';
import { MEDICAL_QA_RUBRIC, PASS_THRESHOLDS } from './rubric';
import type { DialogueTurn, EncounterQaReport, PassStatus, QaFinding } from './types';
import { buildReceiptPayload } from './receipt';
import { CRITICAL_ALLERGY_TERMS, FREQUENCY_PAIRS, extractNumericTokens } from './lexicon';

/**
 * Layer 1 — deterministic clinical guardrails.
 *
 * Runs before (and independently of) any LLM call. Checks exact numeric
 * dosages/units/day counts, critical allergy terms and dosing schedules across
 * the source and interpreted turns. No network, no randomness: same input,
 * same findings.
 */
export function runDeterministicTurnChecks(turn: DialogueTurn): QaFinding[] {
  const findings: QaFinding[] = [];
  const seen = new Set<string>();
  const push = (finding: QaFinding) => {
    if (seen.has(finding.findingId)) return;
    seen.add(finding.findingId);
    findings.push(finding);
  };

  // 1. Numeric & dosage verification (language-agnostic: both sides normalize
  //    to canonical tokens such as "15mg" / "7day" / "2tablet").
  const sourceNums = extractNumericTokens(turn.sourceText);
  const interpNums = extractNumericTokens(turn.interpretedText);

  for (const num of sourceNums) {
    if (!interpNums.includes(num)) {
      const rule = MEDICAL_QA_RUBRIC.DOSAGE_OR_NUMERIC_MISMATCH;
      push({
        findingId: `DET-NUM-${turn.turnIndex}-${num}`,
        turnIndex: turn.turnIndex,
        timestamp: turn.timestamp,
        category: rule.category,
        severity: rule.severity,
        pointDeduction: rule.pointDeduction,
        sourceQuote: turn.sourceText,
        interpretedQuote: turn.interpretedText,
        detectedEvidence: `Source value "${num}" is missing or altered in the rendering (rendered side: ${
          interpNums.join(', ') || 'no numeric values'
        }).`,
        coachingNote:
          'Write down every medication strength, concentration, volume and day count on your notepad before rendering it.',
        detectionSource: 'DETERMINISTIC_RULE',
      });
    }
  }

  // 2. Critical allergy / contraindication preservation (both directions).
  for (const item of CRITICAL_ALLERGY_TERMS) {
    const inSourceEn = item.en.test(turn.sourceText);
    const inSourceEs = item.es.test(turn.sourceText);
    const inInterpEn = item.en.test(turn.interpretedText);
    const inInterpEs = item.es.test(turn.interpretedText);

    if ((inSourceEn && !inInterpEs) || (inSourceEs && !inInterpEn)) {
      const rule = MEDICAL_QA_RUBRIC.OMITTED_ALLERGY_OR_CONTRAINDICATION;
      push({
        findingId: `DET-ALG-${turn.turnIndex}-${item.label.replace(/\s+/g, '_')}`,
        turnIndex: turn.turnIndex,
        timestamp: turn.timestamp,
        category: rule.category,
        severity: rule.severity,
        pointDeduction: rule.pointDeduction,
        sourceQuote: turn.sourceText,
        interpretedQuote: turn.interpretedText,
        detectedEvidence: `Critical safety term (${item.label}) was stated by the speaker but is missing from the rendered turn.`,
        coachingNote:
          'Never summarize patient history when an allergy or adverse drug reaction is mentioned — render it verbatim.',
        detectionSource: 'DETERMINISTIC_RULE',
      });
    }
  }

  // 3. Dosing frequency & timing (English source → Spanish rendering).
  for (const freq of FREQUENCY_PAIRS) {
    const inSourceEn = freq.en.test(turn.sourceText);
    const inInterpEs = freq.es.test(turn.interpretedText);
    if (inSourceEn && !inInterpEs) {
      const rule = MEDICAL_QA_RUBRIC.FREQUENCY_OR_TIMING_ERROR;
      push({
        findingId: `DET-FRQ-${turn.turnIndex}-${freq.label.replace(/\s+/g, '_')}`,
        turnIndex: turn.turnIndex,
        timestamp: turn.timestamp,
        category: rule.category,
        severity: rule.severity,
        pointDeduction: rule.pointDeduction,
        sourceQuote: turn.sourceText,
        interpretedQuote: turn.interpretedText,
        detectedEvidence: `Dosing schedule "${freq.label}" was omitted or altered in the Spanish rendering.`,
        coachingNote:
          'Confirm both the dose amount and the administration frequency before moving to the next sentence.',
        detectionSource: 'DETERMINISTIC_RULE',
      });
    }
  }

  return findings;
}

/**
 * Merge deterministic findings with optional semantic (Bedrock) findings,
 * compute the weighted NCIHC score and seal the report with a SHA-256 receipt.
 */
export function buildScoredQaReport(params: {
  encounterId: string;
  interpreterLabel: string;
  specialty: string;
  turns: DialogueTurn[];
  semanticFindings?: QaFinding[];
}): EncounterQaReport {
  const deterministicFindings = params.turns.flatMap((turn) =>
    runDeterministicTurnChecks(turn),
  );

  // Merge semantic findings, deduplicating against deterministic findings on the same turn + category.
  const merged: QaFinding[] = [...deterministicFindings];
  for (const sf of params.semanticFindings ?? []) {
    const alreadyCaught = merged.some(
      (f) => f.turnIndex === sf.turnIndex && f.category === sf.category,
    );
    if (!alreadyCaught) merged.push(sf);
  }

  const totalDeduction = merged.reduce((sum, f) => sum + f.pointDeduction, 0);
  const overallScore = Math.max(0, 100 - totalDeduction);

  const criticalCount = merged.filter((f) => f.severity === 'CRITICAL').length;
  const majorCount = merged.filter((f) => f.severity === 'MAJOR').length;
  const minorCount = merged.filter((f) => f.severity === 'MINOR').length;

  let passStatus: PassStatus = 'CERTIFIED_PASS';
  if (criticalCount > 0 || overallScore < PASS_THRESHOLDS.criticalFailBelowScore) {
    passStatus = 'CRITICAL_SAFETY_FAIL';
  } else if (overallScore < PASS_THRESHOLDS.certifiedPassMinScore || majorCount > 0) {
    passStatus = 'COACHING_REQUIRED';
  }

  const sha256Receipt = crypto
    .createHash('sha256')
    .update(
      buildReceiptPayload({
        encounterId: params.encounterId,
        interpreterLabel: params.interpreterLabel,
        specialty: params.specialty,
        turns: params.turns,
        findings: merged,
        overallScore,
        passStatus,
      }),
    )
    .digest('hex');

  return {
    encounterId: params.encounterId,
    interpreterLabel: params.interpreterLabel,
    specialty: params.specialty,
    evaluatedAt: new Date().toISOString(),
    overallScore,
    passStatus,
    criticalCount,
    majorCount,
    minorCount,
    findings: merged,
    sha256Receipt,
  };
}
