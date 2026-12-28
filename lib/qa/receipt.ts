import type { DialogueTurn, PassStatus, QaFinding } from './types';

export interface ReceiptPayloadParams {
  encounterId: string;
  interpreterLabel: string;
  specialty: string;
  turns: DialogueTurn[];
  findings: QaFinding[];
  overallScore: number;
  passStatus: PassStatus;
}

/**
 * Canonical string that gets hashed into the SHA-256 receipt.
 *
 * The key order here is the contract: the server seals the report with this
 * exact string and the browser re-computes it to verify integrity. Keep this
 * module free of Node-only imports so both sides share one implementation.
 */
export function buildReceiptPayload(params: ReceiptPayloadParams): string {
  return JSON.stringify({
    encounterId: params.encounterId,
    interpreterLabel: params.interpreterLabel,
    specialty: params.specialty,
    turns: params.turns,
    findings: params.findings,
    overallScore: params.overallScore,
    passStatus: params.passStatus,
  });
}
