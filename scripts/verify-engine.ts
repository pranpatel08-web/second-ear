import crypto from 'node:crypto';
import { CLINICAL_ENCOUNTER_PRESETS } from '../lib/qa/presets';
import { buildScoredQaReport } from '../lib/qa/engine';
import { buildReceiptPayload } from '../lib/qa/receipt';
import { parseTranscriptText, serializeTurnsToText } from '../lib/qa/parseTranscript';

let failures = 0;

function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    console.log(`  PASS  ${name}`);
  } else {
    failures += 1;
    console.error(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const EXPECTED: Record<string, { score: number; status: string; findings: number }> = {
  'ENC-PED-001': { score: 45, status: 'CRITICAL_SAFETY_FAIL', findings: 2 },
  'ENC-ER-002': { score: 60, status: 'CRITICAL_SAFETY_FAIL', findings: 1 },
  'ENC-CARD-003': { score: 100, status: 'CERTIFIED_PASS', findings: 0 },
  'ENC-GER-004': { score: 100, status: 'CERTIFIED_PASS', findings: 0 },
};

console.log('\nSecond Ear — engine verification\n');

for (const preset of CLINICAL_ENCOUNTER_PRESETS) {
  const report = buildScoredQaReport({
    encounterId: preset.encounterId,
    interpreterLabel: preset.interpreterLabel,
    specialty: preset.specialty,
    turns: preset.turns,
  });
  const want = EXPECTED[preset.encounterId];
  console.log(`${preset.encounterId}: score=${report.overallScore} status=${report.passStatus} findings=${report.findings.length}`);
  for (const f of report.findings) {
    console.log(`    - [${f.severity} -${f.pointDeduction}] T${f.turnIndex} ${f.category}: ${f.detectedEvidence}`);
  }
  check(
    `${preset.encounterId} score === ${want.score}`,
    report.overallScore === want.score,
    `got ${report.overallScore}`,
  );
  check(`${preset.encounterId} status === ${want.status}`, report.passStatus === want.status, report.passStatus);
  check(`${preset.encounterId} findings === ${want.findings}`, report.findings.length === want.findings, String(report.findings.length));
  check(`${preset.encounterId} receipt is 64 hex chars`, /^[a-f0-9]{64}$/.test(report.sha256Receipt));

  // Receipt must be reproducible from the canonical payload.
  const payload = buildReceiptPayload({
    encounterId: report.encounterId,
    interpreterLabel: report.interpreterLabel,
    specialty: report.specialty,
    turns: preset.turns,
    findings: report.findings,
    overallScore: report.overallScore,
    passStatus: report.passStatus,
  });
  const rehash = crypto.createHash('sha256').update(payload).digest('hex');
  check(`${preset.encounterId} receipt re-hash matches`, rehash === report.sha256Receipt);

  // Tampering must change the digest.
  const tampered = buildReceiptPayload({
    encounterId: report.encounterId,
    interpreterLabel: report.interpreterLabel,
    specialty: report.specialty,
    turns: preset.turns,
    findings: report.findings,
    overallScore: 100,
    passStatus: 'CERTIFIED_PASS',
  });
  if (report.passStatus !== 'CERTIFIED_PASS') {
    const tamperHash = crypto.createHash('sha256').update(tampered).digest('hex');
    check(`${preset.encounterId} tampered receipt differs`, tamperHash !== report.sha256Receipt);
  }
}

// Determinism: same input twice → identical report (except evaluatedAt).
const a = buildScoredQaReport({ encounterId: 'X', interpreterLabel: 'I', specialty: 'S', turns: CLINICAL_ENCOUNTER_PRESETS[0].turns });
const b = buildScoredQaReport({ encounterId: 'X', interpreterLabel: 'I', specialty: 'S', turns: CLINICAL_ENCOUNTER_PRESETS[0].turns });
check('deterministic receipt across runs', a.sha256Receipt === b.sha256Receipt);

// Parser: serialize → parse round-trips the preset turns.
const text = serializeTurnsToText(CLINICAL_ENCOUNTER_PRESETS[0].turns);
check('serializer labels Spanish-source turns ES:', text.includes('ES: ¿Cuánto tiempo tiene que tomar la medicina'));
check('serializer labels English-source turns EN:', text.includes('EN: Give him 15 mg of the suspension'));
const parsed = parseTranscriptText(text);
check('parser round-trip turn count', parsed.length === CLINICAL_ENCOUNTER_PRESETS[0].turns.length, String(parsed.length));
check('parser round-trip text equality', parsed.every((t, i) =>
  t.sourceText === CLINICAL_ENCOUNTER_PRESETS[0].turns[i].sourceText &&
  t.interpretedText === CLINICAL_ENCOUNTER_PRESETS[0].turns[i].interpretedText));
const reparsedReport = buildScoredQaReport({ encounterId: 'ENC-PED-001', interpreterLabel: 'Interpreter #104 (ES-US)', specialty: 'Pediatrics Discharge', turns: parsed });
check('parser round-trip produces same score', reparsedReport.overallScore === 45, String(reparsedReport.overallScore));

// Parser: rejects malformed input with a helpful error.
let threw = false;
try { parseTranscriptText('EN: hello only one line'); } catch { threw = true; }
check('parser rejects odd line block', threw);

// JSON array input still works.
const jsonTurns = parseTranscriptText(JSON.stringify(CLINICAL_ENCOUNTER_PRESETS[1].turns));
check('parser accepts JSON array', jsonTurns.length === 3);

console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}\n`);
process.exit(failures === 0 ? 0 : 1);
