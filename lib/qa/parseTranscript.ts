import type { DialogueTurn } from './types';

/**
 * Plain-text transcript format — one turn per two consecutive lines:
 *
 *   [00:14] EN: Good afternoon. Based on Mateo's ear exam...
 *   [00:18] ES: Buenas tardes. Según el examen del oído de Mateo...
 *
 * The first line is what was said (EN: or ES: tells the source language);
 * the second line is how the interpreter rendered it. Timestamps are optional
 * and blocks may be separated by blank lines. A JSON array of turn objects
 * ({ sourceText, interpretedText, ... }) is also accepted.
 */

const LINE_RE =
  /^(?:\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*)?(EN|ES)\s*[:\-]\s*(.+)$/i;

interface ParsedLine {
  timestamp: string;
  lang: 'EN' | 'ES';
  text: string;
}

function parseLine(line: string): ParsedLine | null {
  const m = LINE_RE.exec(line.trim());
  if (!m) return null;
  return {
    timestamp: m[1] ?? '',
    lang: m[2].toUpperCase() as 'EN' | 'ES',
    text: m[3].trim(),
  };
}

function coerceTurn(raw: Record<string, unknown>, index: number): DialogueTurn | null {
  const sourceText = typeof raw.sourceText === 'string' ? raw.sourceText.trim() : '';
  const interpretedText =
    typeof raw.interpretedText === 'string' ? raw.interpretedText.trim() : '';
  if (!sourceText || !interpretedText) return null;
  return {
    turnIndex: index + 1,
    timestamp:
      typeof raw.timestamp === 'string' && raw.timestamp.trim()
        ? raw.timestamp.trim()
        : `T${index + 1}`,
    speakerRole:
      typeof raw.speakerRole === 'string' && raw.speakerRole.trim()
        ? raw.speakerRole.trim()
        : 'CUSTOM',
    sourceText,
    interpretedText,
  };
}

export function parseTranscriptText(input: string): DialogueTurn[] {
  const text = input.replace(/\r\n/g, '\n').trim();
  if (!text) {
    throw new Error('Paste a transcript first — two lines per turn, e.g. "EN: ..." then "ES: ...".');
  }

  // JSON array of turn objects. (A plain-text line can also start with "["
  // when it carries a [00:14] timestamp, so a failed JSON.parse just falls
  // through to the line-based format.)
  if (text.startsWith('[')) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    if (Array.isArray(parsed)) {
      const turns = parsed
        .map((item, i) =>
          item && typeof item === 'object'
            ? coerceTurn(item as Record<string, unknown>, i)
            : null,
        )
        .filter((t): t is DialogueTurn => t !== null);
      if (turns.length === 0) {
        throw new Error('No usable turns found — each object needs sourceText and interpretedText.');
      }
      return turns;
    }
  }

  const blocks = text.split(/\n\s*\n/);
  const turns: DialogueTurn[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'));

    if (lines.length === 0) continue;

    if (lines.length % 2 !== 0) {
      throw new Error(
        `A turn needs two lines — what was said, then the interpreter's rendering. This block has ${lines.length} line(s) starting with: "${lines[0].slice(0, 48)}…"`,
      );
    }

    for (let i = 0; i < lines.length; i += 2) {
      const source = parseLine(lines[i]);
      const rendered = parseLine(lines[i + 1]);
      if (!source || !rendered) {
        const bad = !source ? lines[i] : lines[i + 1];
        throw new Error(
          `Every line must start with "EN:" or "ES:" (optionally after a timestamp like [00:14]). Got: "${bad.slice(0, 64)}"`,
        );
      }
      turns.push({
        turnIndex: turns.length + 1,
        timestamp: source.timestamp || `T${turns.length + 1}`,
        speakerRole: source.lang === 'EN' ? 'EN_SOURCE' : 'ES_SOURCE',
        sourceText: source.text,
        interpretedText: rendered.text,
      });
    }
  }

  if (turns.length === 0) {
    throw new Error('No turns found. Use two lines per turn: "EN: …" then "ES: …".');
  }

  return turns;
}

/** Render turns back into the plain-text format (used to pre-fill the editor). */
export function serializeTurnsToText(turns: DialogueTurn[]): string {
  return turns
    .map((turn) => {
      const role = (turn.speakerRole || '').toUpperCase();
      const isEsSource = /(^|_)ES($|_)/.test(role) && !/(^|_)EN($|_)/.test(role);
      const src = isEsSource ? 'ES' : 'EN';
      const tgt = isEsSource ? 'EN' : 'ES';
      const ts = turn.timestamp && !turn.timestamp.startsWith('T') ? `[${turn.timestamp}] ` : '';
      return `${ts}${src}: ${turn.sourceText}\n${ts}${tgt}: ${turn.interpretedText}`;
    })
    .join('\n\n');
}
