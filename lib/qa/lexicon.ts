/**
 * Bilingual clinical lexicon used by the deterministic guardrail engine.
 * Pure functions only — safe to import from client components.
 */

export interface BilingualTerm {
  en: RegExp;
  es: RegExp;
  label: string;
}

/** Safety-critical allergy / contraindication terms that must survive interpretation. */
export const CRITICAL_ALLERGY_TERMS: BilingualTerm[] = [
  { en: /\bpenicillin\b/i, es: /\bpenicilina\b/i, label: 'Penicillin allergy' },
  { en: /\bamoxicillin\b/i, es: /\bamoxicilina\b/i, label: 'Amoxicillin allergy' },
  { en: /\bsulfa\b/i, es: /\bsulfas?\b/i, label: 'Sulfa allergy' },
  { en: /\blatex\b/i, es: /\bl[aá]tex\b/i, label: 'Latex allergy' },
  { en: /\bshellfish\b/i, es: /\bmariscos\b/i, label: 'Shellfish allergy' },
  { en: /\bpeanut(s)?\b/i, es: /\bcacahuate(s)?\b|\bman[ií]\b/i, label: 'Peanut allergy' },
];

/** Dosing frequencies and timing instructions that must be rendered faithfully. */
export const FREQUENCY_PAIRS: BilingualTerm[] = [
  { en: /\btwice\s+(a\s+day|daily)\b/i, es: /\bdos\s+veces\s+al\s+d[ií]a\b/i, label: 'Twice daily (BID)' },
  { en: /\bthree\s+times\s+(a\s+day|daily)\b/i, es: /\btres\s+veces\s+al\s+d[ií]a\b/i, label: 'Three times daily (TID)' },
  { en: /\bevery\s+6\s+hours\b/i, es: /\bcada\s+6\s+horas\b/i, label: 'Every 6 hours (q6h)' },
  { en: /\bevery\s+8\s+hours\b/i, es: /\bcada\s+8\s+horas\b/i, label: 'Every 8 hours (q8h)' },
  { en: /\bon\s+an\s+empty\s+stomach\b/i, es: /\ben\s+ayunas\b|\bcon\s+el\s+est[oó]mago\s+vac[ií]o\b/i, label: 'Empty stomach' },
];

/**
 * Numeric token pattern: a number plus its (optional) unit, in English or Spanish.
 * Longer unit spellings are listed first so the alternation prefers them.
 */
const NUMERIC_TOKEN_PATTERN =
  /\b\d+(?:[.,]\d+)?\s*(?:(?:miligramos?|microgramos?|centigramos?|kilogramos?|gramos?|mililitros?|litros?|tabletas?|tablets?|c[aá]psulas?|capsules?|unidades?|units?|gotas?|d[ií]as?|days?|horas?|hours?|mcg|mg|kg|ml|g|l|%)(?![a-záéíóúüñ]))?/gi;

/**
 * Canonical unit aliases so that "15 mg" and "15 miligramos" resolve to the
 * same token ("15mg"), and "2 tablets" and "2 tabletas" both resolve to "2tablet".
 */
function canonicalizeUnits(token: string): string {
  let t = token;

  if (/microgramos?$/.test(t)) t = t.replace(/microgramos?$/, 'mcg');
  else if (/miligramos?$/.test(t)) t = t.replace(/miligramos?$/, 'mg');
  else if (/centigramos?$/.test(t)) t = t.replace(/centigramos?$/, 'cg');
  else if (/kilogramos?$/.test(t)) t = t.replace(/kilogramos?$/, 'kg');
  else if (/gramos?$/.test(t)) t = t.replace(/gramos?$/, 'g');
  else if (/mililitros?$/.test(t)) t = t.replace(/mililitros?$/, 'ml');
  else if (/litros?$/.test(t)) t = t.replace(/litros?$/, 'l');
  else if (/tabletas?$/.test(t)) t = t.replace(/tabletas?$/, 'tablet');
  else if (/c[aá]psulas?$/.test(t)) t = t.replace(/c[aá]psulas?$/, 'capsule');
  else if (/unidades?$/.test(t)) t = t.replace(/unidades?$/, 'units');
  else if (/gotas?$/.test(t)) t = t.replace(/gotas?$/, 'drops');
  else if (/d[ií]as?$/.test(t)) t = t.replace(/d[ií]as?$/, 'days');
  else if (/horas?$/.test(t)) t = t.replace(/horas?$/, 'hours');

  // Unify singular/plural so "2 tablets" === "2 tablet".
  t = t.replace(/(\d)(tablet|capsule|day|hour|unit|drop)s$/, '$1$2');
  return t;
}

export function normalizeToken(raw: string): string {
  const compact = raw.toLowerCase().replace(/\s+/g, '').replace(',', '.');
  return canonicalizeUnits(compact);
}

export interface NumericTokenSpan {
  start: number;
  end: number;
  raw: string;
  token: string;
}

/** All numeric tokens in `text` with their character offsets (for UI highlighting). */
export function extractNumericTokenSpans(text: string): NumericTokenSpan[] {
  const spans: NumericTokenSpan[] = [];
  const re = new RegExp(NUMERIC_TOKEN_PATTERN.source, 'gi');
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const raw = match[0].trimEnd();
    spans.push({
      start: match.index,
      end: match.index + raw.length,
      raw,
      token: normalizeToken(raw),
    });
  }
  return spans;
}

/** Canonical numeric tokens found in `text`, e.g. ["15mg", "7day"]. */
export function extractNumericTokens(text: string): string[] {
  return extractNumericTokenSpans(text).map((s) => s.token);
}
