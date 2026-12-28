import { NextRequest, NextResponse } from 'next/server';
import { generateText } from 'ai';
import { createAmazonBedrock } from '@ai-sdk/amazon-bedrock';
import { fromNodeProviderChain } from '@aws-sdk/credential-providers';
import { buildScoredQaReport } from '@/lib/qa/engine';
import { MEDICAL_QA_RUBRIC, type ErrorCategory } from '@/lib/qa/rubric';
import type { AiEngineStatus, DialogueTurn, QaFinding } from '@/lib/qa/types';

const DEFAULT_MODEL_ID = 'us.amazon.nova-lite-v1:0';
const MAX_TURNS = 60;
const MAX_TEXT_LENGTH = 4000;

const ALLOWED_CATEGORIES = new Set<ErrorCategory>(
  Object.keys(MEDICAL_QA_RUBRIC) as ErrorCategory[],
);

interface AuditRequestBody {
  encounterId?: unknown;
  interpreterLabel?: unknown;
  specialty?: unknown;
  turns?: unknown;
  enableSemanticAi?: unknown;
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

/** Validates and canonicalizes turns (fixed key order matters for the SHA-256 receipt). */
function normalizeTurns(raw: unknown): DialogueTurn[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_TURNS) return null;
  const turns: DialogueTurn[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') return null;
    const record = item as Record<string, unknown>;
    const sourceText = cleanText(record.sourceText, MAX_TEXT_LENGTH);
    const interpretedText = cleanText(record.interpretedText, MAX_TEXT_LENGTH);
    if (!sourceText || !interpretedText) return null;
    turns.push({
      turnIndex: i + 1,
      timestamp: cleanText(record.timestamp, 16) || `T${i + 1}`,
      speakerRole: cleanText(record.speakerRole, 32) || 'SPEAKER',
      sourceText,
      interpretedText,
    });
  }
  return turns;
}

function resolveModelId(): string {
  return (
    process.env.BEDROCK_MODEL_ID ||
    process.env.AI_MODEL_ID ||
    DEFAULT_MODEL_ID
  ).trim();
}

function resolveBedrockRegion(): string | undefined {
  return process.env.BEDROCK_REGION || process.env.AWS_REGION || undefined;
}

function buildSystemPrompt(): string {
  return `You are a certified NCIHC Medical Interpreting Quality Assurance Auditor evaluating English <-> Spanish clinical encounters.

Analyze each dialogue turn for subtle semantic or clinical errors that exact string matching might miss:
- CLINICAL_TERM_DISTORTION (e.g., benign vs. malignant, antibiotic vs. painkiller, hypertension vs. hypotension)
- NEGATION_REVERSAL (e.g., flipping "no chest pain" to "chest pain" or "do not take with food" to "take with food")
- ROLE_BOUNDARY_OR_UNPROMPTED_ADVICE (interpreter answers for the patient/clinician or gives personal medical advice)
- MINOR_OMISSION_OR_ADDITION (non-critical phrasing drift)
- DOSAGE_OR_NUMERIC_MISMATCH, OMITTED_ALLERGY_OR_CONTRAINDICATION, or FREQUENCY_OR_TIMING_ERROR only if expressed in words (e.g., "half a tablet" rendered as "two tablets")

Rules:
1. Do NOT invent errors if the interpretation accurately preserves clinical meaning and register.
2. Every finding must point to an actual span of the provided turn text.
3. Return ONLY valid JSON matching this exact shape (no markdown fences, no commentary):
{
  "semanticFindings": [
    {
      "turnIndex": 1,
      "category": "CLINICAL_TERM_DISTORTION",
      "detectedEvidence": "Concise explanation of the semantic or clinical shift",
      "coachingNote": "Actionable NCIHC-aligned coaching tip for the interpreter"
    }
  ]
}
Return {"semanticFindings": []} when the interpretation is accurate.`;
}

async function runBedrockSemanticCheck(turns: DialogueTurn[]): Promise<{
  findings: QaFinding[];
  aiUsed: boolean;
  fallbackReason?: string;
}> {
  const region = resolveBedrockRegion();
  if (!region) {
    return {
      findings: [],
      aiUsed: false,
      fallbackReason:
        'Amazon Bedrock is not configured in this environment — deterministic guardrails only.',
    };
  }

  try {
    const bedrock = createAmazonBedrock({
      region,
      credentialProvider: fromNodeProviderChain(),
    });
    const model = bedrock(resolveModelId());

    const userPayload = JSON.stringify(
      turns.map((t) => ({
        turnIndex: t.turnIndex,
        timestamp: t.timestamp,
        speakerRole: t.speakerRole,
        sourceText: t.sourceText,
        interpretedText: t.interpretedText,
      })),
    );

    const { text } = await generateText({
      model,
      instructions: buildSystemPrompt(),
      prompt: `Audit these bilingual clinical dialogue turns and return JSON:\n${userPayload}`,
      temperature: 0,
      maxOutputTokens: 1500,
      maxRetries: 0,
      timeout: 25000,
    });

    const rawText = (text || '{}').trim();
    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '');

    let parsed: {
      semanticFindings?: Array<{
        turnIndex?: unknown;
        category?: unknown;
        detectedEvidence?: unknown;
        coachingNote?: unknown;
      }>;
    };
    try {
      parsed = JSON.parse(cleanedJson);
    } catch {
      return {
        findings: [],
        aiUsed: false,
        fallbackReason: 'Bedrock returned a response that was not valid JSON — deterministic guardrails only.',
      };
    }

    const validatedFindings: QaFinding[] = [];
    const seenIds = new Set<string>();

    for (const item of parsed.semanticFindings ?? []) {
      const category = String(item.category ?? '') as ErrorCategory;
      if (!ALLOWED_CATEGORIES.has(category)) continue;

      const turnIndex = Number(item.turnIndex);
      const matchedTurn = turns.find((t) => t.turnIndex === turnIndex);
      if (!matchedTurn) continue;

      const findingId = `SEM-${matchedTurn.turnIndex}-${category}`;
      if (seenIds.has(findingId)) continue;
      seenIds.add(findingId);

      const rule = MEDICAL_QA_RUBRIC[category];
      validatedFindings.push({
        findingId,
        turnIndex: matchedTurn.turnIndex,
        timestamp: matchedTurn.timestamp,
        category: rule.category,
        severity: rule.severity,
        pointDeduction: rule.pointDeduction,
        sourceQuote: matchedTurn.sourceText,
        interpretedQuote: matchedTurn.interpretedText,
        detectedEvidence:
          cleanText(item.detectedEvidence, 500) || 'Semantic clinical shift detected.',
        coachingNote:
          cleanText(item.coachingNote, 500) ||
          'Preserve exact clinical register and meaning without paraphrasing.',
        detectionSource: 'SEMANTIC_ALIGNER',
      });
    }

    return { findings: validatedFindings, aiUsed: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown Bedrock error';
    return {
      findings: [],
      aiUsed: false,
      fallbackReason: `Bedrock semantic check unavailable (${message.slice(0, 180)}) — deterministic guardrails only.`,
    };
  }
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  try {
    let body: AuditRequestBody | null = null;
    try {
      body = (await req.json()) as AuditRequestBody;
    } catch {
      body = null;
    }

    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
    }

    const turns = normalizeTurns(body.turns);
    if (!turns) {
      return NextResponse.json(
        {
          error:
            'Request must include 1–60 turns, each with non-empty sourceText and interpretedText.',
        },
        { status: 400 },
      );
    }

    const encounterId =
      cleanText(body.encounterId, 64) || `ENC-${Date.now().toString(36).toUpperCase()}`;
    const interpreterLabel =
      cleanText(body.interpreterLabel, 64) || 'Interpreter (custom)';
    const specialty = cleanText(body.specialty, 64) || 'General clinical encounter';
    const enableSemanticAi = body.enableSemanticAi !== false;

    let semanticFindings: QaFinding[] = [];
    let aiEngineStatus: AiEngineStatus = 'DETERMINISTIC_ONLY';
    let aiFallbackNote: string | undefined;

    if (enableSemanticAi) {
      const aiResult = await runBedrockSemanticCheck(turns);
      semanticFindings = aiResult.findings;
      if (aiResult.aiUsed) {
        aiEngineStatus = 'BEDROCK_ACTIVE';
      } else {
        aiFallbackNote = aiResult.fallbackReason;
      }
    } else {
      aiFallbackNote = 'Semantic AI check disabled for this request.';
    }

    // Merge deterministic guardrails + Bedrock findings, score against the NCIHC rubric, and seal a SHA-256 receipt.
    const report = buildScoredQaReport({
      encounterId,
      interpreterLabel,
      specialty,
      turns,
      semanticFindings,
    });

    return NextResponse.json({
      report,
      turns,
      meta: {
        aiEngineStatus,
        modelId: resolveModelId(),
        aiFallbackNote,
        zeroPhiRetention: true,
        elapsedMs: Date.now() - startedAt,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to process QA audit.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
