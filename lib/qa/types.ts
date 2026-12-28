import type { ErrorCategory, ErrorSeverity } from './rubric';

/** One bilingual exchange: what was said, and how the interpreter rendered it. */
export interface DialogueTurn {
  turnIndex: number;
  /** Display timestamp, e.g. "00:48". */
  timestamp: string;
  /** Who produced the source utterance, e.g. "CLINICIAN_EN" or "PATIENT_ES". */
  speakerRole: string;
  /** The original utterance (English or Spanish). */
  sourceText: string;
  /** The interpreter's rendering into the other language. */
  interpretedText: string;
}

export interface QaFinding {
  findingId: string;
  turnIndex: number;
  timestamp: string;
  category: ErrorCategory;
  severity: ErrorSeverity;
  pointDeduction: number;
  sourceQuote: string;
  interpretedQuote: string;
  detectedEvidence: string;
  coachingNote: string;
  detectionSource: 'DETERMINISTIC_RULE' | 'SEMANTIC_ALIGNER';
}

export type PassStatus =
  | 'CERTIFIED_PASS'
  | 'COACHING_REQUIRED'
  | 'CRITICAL_SAFETY_FAIL';

export interface EncounterQaReport {
  encounterId: string;
  interpreterLabel: string;
  specialty: string;
  evaluatedAt: string;
  overallScore: number;
  passStatus: PassStatus;
  criticalCount: number;
  majorCount: number;
  minorCount: number;
  findings: QaFinding[];
  sha256Receipt: string;
}

export type AiEngineStatus =
  | 'BEDROCK_ACTIVE'
  | 'FALLBACK_AI_ACTIVE'
  | 'DETERMINISTIC_ONLY';

export interface AuditMeta {
  aiEngineStatus: AiEngineStatus;
  modelId: string;
  aiFallbackNote?: string;
  zeroPhiRetention: boolean;
  elapsedMs?: number;
}

/** Shape returned by POST /api/audit. `turns` are the normalized turns the receipt was sealed over. */
export interface AuditApiResponse {
  report: EncounterQaReport;
  turns: DialogueTurn[];
  meta: AuditMeta;
}

export interface LedgerEntry {
  id: number;
  encounter_code: string;
  specialty: string;
  interpreter_label: string;
  overall_score: number;
  pass_status: PassStatus;
  critical_count: number;
  major_count: number;
  minor_count: number;
  sha256_receipt: string;
  engine: string;
  created_at: string;
}

export interface LedgerApiResponse {
  configured: boolean;
  entries: LedgerEntry[];
  note?: string;
}
