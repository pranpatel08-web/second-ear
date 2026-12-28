/**
 * Second Ear — NCIHC-aligned clinical interpreting QA rubric.
 *
 * Severity weights are fixed here so that every finding has a deterministic
 * point deduction. Both the deterministic guardrail engine and the Amazon
 * Bedrock semantic aligner score against this single rubric.
 */

export type ErrorCategory =
  | 'DOSAGE_OR_NUMERIC_MISMATCH'
  | 'OMITTED_ALLERGY_OR_CONTRAINDICATION'
  | 'CLINICAL_TERM_DISTORTION'
  | 'FREQUENCY_OR_TIMING_ERROR'
  | 'NEGATION_REVERSAL'
  | 'ROLE_BOUNDARY_OR_UNPROMPTED_ADVICE'
  | 'MINOR_OMISSION_OR_ADDITION';

export type ErrorSeverity = 'CRITICAL' | 'MAJOR' | 'MINOR';

export interface RubricRule {
  category: ErrorCategory;
  label: string;
  severity: ErrorSeverity;
  pointDeduction: number;
  clinicalRationale: string;
  ncihcStandardRef: string;
}

export const MEDICAL_QA_RUBRIC: Record<ErrorCategory, RubricRule> = {
  DOSAGE_OR_NUMERIC_MISMATCH: {
    category: 'DOSAGE_OR_NUMERIC_MISMATCH',
    label: 'Dosage, Unit, or Vital Sign Mismatch',
    severity: 'CRITICAL',
    pointDeduction: 35,
    clinicalRationale:
      'Altered medication strength, volume, or lab/vital numbers can cause acute toxicity or under-treatment.',
    ncihcStandardRef: 'NCIHC Standard 1: Accuracy (Complete & Unaltered Meaning)',
  },
  OMITTED_ALLERGY_OR_CONTRAINDICATION: {
    category: 'OMITTED_ALLERGY_OR_CONTRAINDICATION',
    label: 'Omitted Allergy, Reaction, or Contraindication',
    severity: 'CRITICAL',
    pointDeduction: 40,
    clinicalRationale:
      'Dropping a drug allergy, pregnancy status, or red-flag symptom creates immediate life-safety risk.',
    ncihcStandardRef: 'NCIHC Standard 1: Accuracy & Patient Safety',
  },
  NEGATION_REVERSAL: {
    category: 'NEGATION_REVERSAL',
    label: 'Affirmation / Negation Reversal',
    severity: 'CRITICAL',
    pointDeduction: 35,
    clinicalRationale:
      'Flipping "do not take" to "take" or "no chest pain" to "chest pain" directly reverses clinical decisions.',
    ncihcStandardRef: 'NCIHC Standard 1: Accuracy',
  },
  CLINICAL_TERM_DISTORTION: {
    category: 'CLINICAL_TERM_DISTORTION',
    label: 'Medical Terminology or Anatomy Distortion',
    severity: 'MAJOR',
    pointDeduction: 20,
    clinicalRationale:
      'Mistranslating anatomical sites, diagnoses (e.g., benign vs. malignant), or drug classes impairs informed consent.',
    ncihcStandardRef: 'NCIHC Standard 1: Accuracy & Register Preservation',
  },
  FREQUENCY_OR_TIMING_ERROR: {
    category: 'FREQUENCY_OR_TIMING_ERROR',
    label: 'Dosing Schedule or Duration Distortion',
    severity: 'MAJOR',
    pointDeduction: 20,
    clinicalRationale:
      'Changing "twice daily for 7 days" to "once daily" compromises therapeutic efficacy.',
    ncihcStandardRef: 'NCIHC Standard 1: Accuracy',
  },
  ROLE_BOUNDARY_OR_UNPROMPTED_ADVICE: {
    category: 'ROLE_BOUNDARY_OR_UNPROMPTED_ADVICE',
    label: 'Role Boundary Drift / Unprompted Clinical Advice',
    severity: 'MAJOR',
    pointDeduction: 15,
    clinicalRationale:
      'Interpreter answers on behalf of clinician/patient or injects personal medical opinions.',
    ncihcStandardRef: 'NCIHC Standard 5: Role Boundaries & Impartiality',
  },
  MINOR_OMISSION_OR_ADDITION: {
    category: 'MINOR_OMISSION_OR_ADDITION',
    label: 'Non-Clinical Omission or Stylistic Addition',
    severity: 'MINOR',
    pointDeduction: 5,
    clinicalRationale:
      'Minor phrasing drift that does not alter diagnosis, consent, or treatment adherence.',
    ncihcStandardRef: 'NCIHC Standard 1: Completeness',
  },
};

/** Score thresholds used to derive the encounter pass status. */
export const PASS_THRESHOLDS = {
  /** Any critical finding forces CRITICAL_SAFETY_FAIL regardless of score. */
  certifiedPassMinScore: 90,
  criticalFailBelowScore: 75,
} as const;
