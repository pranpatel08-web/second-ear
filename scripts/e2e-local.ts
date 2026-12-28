import { CLINICAL_ENCOUNTER_PRESETS } from '../lib/qa/presets';
import { buildReceiptPayload } from '../lib/qa/receipt';
import crypto from 'node:crypto';

const BASE = process.env.BASE_URL || 'http://localhost:3100';
const EXPECTED: Record<string, number> = {
  'ENC-PED-001': 45,
  'ENC-ER-002': 60,
  'ENC-CARD-003': 100,
  'ENC-GER-004': 100,
};

let failed = 0;
async function main() {
  for (const p of CLINICAL_ENCOUNTER_PRESETS) {
    const res = await fetch(`${BASE}/api/audit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        encounterId: p.encounterId,
        specialty: p.specialty,
        interpreterLabel: p.interpreterLabel,
        turns: p.turns,
      }),
    });
    const data = await res.json();
    const ok = res.status === 200 && data.report?.overallScore === EXPECTED[p.encounterId];
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${p.encounterId} status=${res.status} score=${data.report?.overallScore} findings=${data.report?.findings?.length} ai=${data.meta?.aiEngineStatus} elapsed=${data.meta?.elapsedMs}ms`);

    if (data.report && data.turns) {
      const payload = buildReceiptPayload({
        encounterId: data.report.encounterId,
        interpreterLabel: data.report.interpreterLabel,
        specialty: data.report.specialty,
        turns: data.turns,
        findings: data.report.findings,
        overallScore: data.report.overallScore,
        passStatus: data.report.passStatus,
      });
      const rehash = crypto.createHash('sha256').update(payload).digest('hex');
      if (rehash !== data.report.sha256Receipt) { failed++; console.log('  FAIL receipt mismatch from response payload'); }
    } else { failed++; console.log('  FAIL missing report/turns in response'); }
  }

  // bad input → 400
  const bad = await fetch(`${BASE}/api/audit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ turns: [] }) });
  if (bad.status !== 400) failed++;
  console.log(`${bad.status === 400 ? 'PASS' : 'FAIL'} empty turns → ${bad.status}`);

  // ledger: local (no backend) expects configured=false; live (EXPECT_LEDGER=true) expects configured=true
  const ledger = await fetch(`${BASE}/api/ledger`);
  const lj = await ledger.json();
  const exp = process.env.EXPECT_LEDGER;
  const ledgerOk = exp ? lj.configured === (exp === 'true') : true;
  if (!ledgerOk) failed++;
  console.log(`${ledgerOk ? 'PASS' : 'FAIL'} ledger configured=${lj.configured} entries=${Array.isArray(lj.entries) ? lj.entries.length : '?'}`);

  console.log(failed === 0 ? '\nE2E OK' : `\nE2E FAILED (${failed})`);
  process.exit(failed === 0 ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
