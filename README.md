# Second Ear — verifiable clinical medical-interpreting QA

**Catch a flipped dosage, a dropped allergy or a changed dosing schedule before it reaches the patient.**
Second Ear audits English ↔ Spanish medical interpreting turns against an NCIHC-aligned rubric —
deterministic guardrails first, Amazon Bedrock semantic alignment second — and seals every report
with a tamper-evident SHA-256 receipt.

**AWS Amplify Your Ideas hackathon · category `#social-good` (health / patient safety)**

| | |
|---|---|
| **Live app (AWS Amplify Gen 3, production)** | https://second-ear.amplify.app |
| Preview environment | https://preview-kgen--second-ear.amplify.app |
| **Demo video (< 3 min)** | _added before submission_ |
| **Builder Center article** | _added before submission_ |
| **Repository** | https://github.com/pranpatel08-web/second-ear |
| **Stack** | Next.js 16 (App Router) · AWS Amplify Gen 3 (`amplify.jsonc`) · Amazon Bedrock (Nova Lite) · Amplify Gen 3 backend (managed Postgres) audit ledger |
| **License** | AGPL-3.0 (`LICENSE`) |

---

## The problem

More than 25 million people in the United States speak English less than "very well" and depend on
medical interpreters for emergency triage, informed consent and hospital discharge. Interpreting
research consistently finds errors in roughly **1 in 3 clinical encounters**, and over half carry
potential clinical consequences — a pediatric dose rendered as _50 mg_ instead of _15 mg_, a
_penicillin_ allergy summarized away as "an antibiotic", "twice daily" turned into "once daily".

Hospitals and Language Service Providers (LSPs) spot-check far fewer than **2% of encounters**,
because a senior-interpreter manual QA review takes 20–30 minutes per session. Second Ear makes
verification of **every** encounter fast, consistent and auditable.

## What Second Ear does

1. **Pick a synthetic encounter** (4 one-click presets) or paste your own transcript — two lines
   per turn: what was said (`EN:` / `ES:`), then the interpreter's rendering.
2. **Layer 1 — deterministic guardrails (no LLM):** normalizes numeric tokens across languages
   (`15 mg` ≡ `15 miligramos`, `2 tablets` ≡ `2 tabletas`, `7 days` ≡ `7 días`) and flags any
   altered or missing dosage/unit/day-count, dropped critical allergy term (penicillin,
   amoxicillin, sulfa, latex …), and changed dosing frequency (twice daily, every 8 hours …).
3. **Layer 2 — Amazon Bedrock semantic alignment:** Amazon Nova Lite at `temperature 0` reviews
   each turn for meaning drift the regexes cannot see — clinical term distortions, negation
   reversals, interpreter role-boundary drift — and returns structured findings that are scored
   against the same rubric. If Bedrock is not configured the app degrades cleanly to the
   deterministic engine.
4. **Layer 3 — NCIHC-aligned scorecard:** weighted deductions (CRITICAL −35/−40, MAJOR −15/−20,
   MINOR −5) produce a 0–100 score and a pass status (`CERTIFIED_PASS`, `COACHING_REQUIRED`,
   `CRITICAL_SAFETY_FAIL`), with a per-turn quote, evidence line and coaching note.
5. **Sealed receipt:** every report is sealed with a SHA-256 digest over the canonical report.
   Click **Verify integrity** to re-hash it in the browser (`VERIFIED, exit 0`) or **Simulate
   tamper** to watch an edited verdict fail the check (`FAIL INTEGRITY, exit 1`).
6. **Audit ledger (optional backend):** de-identified metadata only — encounter code, score,
   severity counts, SHA-256 digest. Never transcript text.

### Presets (all synthetic, fully de-identified)

| Preset | Scenario | Expected result |
|---|---|---|
| `ENC-PED-001` | Pediatric otitis media discharge | **45/100** CRITICAL_SAFETY_FAIL — 15 mg → 50 mg (−35), twice daily → once daily (−20) |
| `ENC-ER-002` | Emergency triage, cellulitis | **60/100** CRITICAL_SAFETY_FAIL — omitted penicillin allergy (−40) |
| `ENC-CARD-003` | Cardiology follow-up discharge | **100/100** CERTIFIED_PASS |
| `ENC-GER-004` | Geriatric wound care (unit aliases) | **100/100** CERTIFIED_PASS — "15 mg" ≡ "15 miligramos", "2 tablets" ≡ "2 tabletas" (no false positive) |

## Architecture

```
Browser (Next.js App Router page, client components)
   │  POST /api/audit            GET/POST /api/ledger
   ▼                                   ▼
Next.js route handlers on AWS Amplify Gen 3 compute
   ├─ lib/qa/engine.ts        deterministic guardrails + rubric scoring + SHA-256 seal
   ├─ Amazon Bedrock          Nova Lite semantic aligner  (via @ai-sdk/amazon-bedrock, Amplify Bedrock integration)
   └─ Amplify Gen 3 backend   managed Postgres "audit_ledger" through the Data API (publishable key, RLS)
```

**AWS services used**

- **AWS Amplify Gen 3** — hosting/compute for the Next.js app (`amplify.jsonc`, `aws amplifygen3 deploy`),
  environment variables and the Bedrock integration (least-privilege IAM, no keys in the app).
- **Amazon Bedrock** — `amazon.nova-lite-v1:0` (US inference profile `us.amazon.nova-lite-v1:0`)
  semantic alignment, temperature 0, max 1,500 output tokens per audit.
- **Amplify Gen 3 backend (managed Postgres)** — de-identified audit ledger (`migrations/20261229000000_create_audit_ledger.sql`),
  reached through the Data API; row-level security grants anonymous `select`/`insert` on the public demo table only.

## Run locally

```bash
npm install
npm run dev            # http://localhost:3000
```

Works out of the box with the deterministic engine and all four presets — **no AWS account needed**.
The header pill shows `Deterministic rule engine` and the scorecard notes that Bedrock is not
configured.

Optional — enable live Bedrock semantic alignment locally (needs AWS credentials in your shell,
e.g. `aws login` or a profile):

```env
# .env.local
BEDROCK_REGION=us-east-1
BEDROCK_MODEL_ID=us.amazon.nova-lite-v1:0
```

On a deployed Amplify Gen 3 app these variables are injected by the Bedrock integration
(`BEDROCK_REGION`, `BEDROCK_MODEL_ID`); set `AI_MODEL_ID` yourself if the integration was created
without `--arn`.

### Tests

```bash
npm run verify         # engine + parser + receipt checks (no network): expects 45 / 60 / 100 / 100
npm run verify:e2e     # HTTP checks against a running server:  BASE_URL=http://localhost:3000 npm run verify:e2e
npm run lint
npm run build
```

## Deploy on AWS Amplify Gen 3

Prerequisites: AWS CLI 2.35+ signed in to your AWS account (`aws login`), Node 22.12+.

```bash
aws amplifygen3 create --name second-ear                       # writes/uses amplify.jsonc, creates the app
aws amplifygen3 integration connect bedrock --name bedrock_semantic \
    --app second-ear --env preview --env production            # injects BEDROCK_REGION + scoped IAM
aws amplifygen3 var set AI_MODEL_ID us.amazon.nova-lite-v1:0 -e preview -e production   # only if the integration is not pinned with --arn
aws amplifygen3 deploy                                         # preview deployment → prints Visit: URL
aws amplifygen3 deploy -e production                           # production deployment
aws amplifygen3 app edit --git . --git-branch main             # optional: auto-deploy on push
```

`deploy` applies `migrations/` to the environment's backend on first run (creates the
`audit_ledger` and `ai_rate_limit` tables). If a backend is not wanted, delete the `"backend"`
block from `amplify.jsonc` — the app then runs website-only and the ledger panel simply stays
hidden.

## Guardrails for the public demo URL

The deployed URL is open to anyone (judges, community voters, bots), so the Bedrock path is fenced:

1. **Per-visitor rate limit** — at most **10 AI-backed audits per visitor per hour**
   (`lib/qa/rateLimit.ts` + `ai_rate_limit` table). Only a salted SHA-256 hash of the client IP is
   stored, never the address or any transcript text. Past the limit the request still gets the full
   deterministic score and receipt — just not the LLM pass.
2. **Hard output cap** — every Bedrock call sets `maxOutputTokens: 800` (`MAX_OUTPUT_TOKENS`).
3. **Input limits** — each transcript side is trimmed to 2,000 characters, the whole transcript to
   12,000 characters (server rejects longer with HTTP 400; the textarea and fields enforce the same
   limits client-side).
4. **On-demand only** — calls go to the `us.amazon.nova-lite-v1:0` system-defined inference
   profile (on-demand); nothing is provisioned, so nothing bills while idle.

While a brand-new AWS account is still under Bedrock verification (quota reads 0 and calls return
`ThrottlingException: Too many tokens per day`), an optional **OpenAI-compatible fallback** can be
switched on with env vars — Bedrock stays primary and the fallback is tried only when Bedrock fails:

```env
AI_FALLBACK_BASE_URL=https://api.groq.com/openai/v1        # or any OpenAI-compatible endpoint
AI_FALLBACK_API_KEY=...
AI_FALLBACK_MODEL=llama-3.3-70b-versatile                  # e.g. a Gemini or Groq model
```

Remove the variables to switch the fallback off again. The response `meta.aiEngineStatus` reports
`BEDROCK_ACTIVE`, `FALLBACK_AI_ACTIVE` or `DETERMINISTIC_ONLY`.

## Repository layout

```
app/
  page.tsx                 — workbench UI (presets, custom transcript, timeline, scorecard, ledger)
  api/audit/route.ts       — deterministic checks + Bedrock semantic aligner → scored report + receipt
  api/ledger/route.ts      — optional Amplify backend ledger proxy (Data API, publishable key)
  layout.tsx, globals.css, icon.svg
components/
  ReceiptVerifier.tsx      — in-browser SHA-256 re-hash + "Simulate tamper"
lib/qa/
  rubric.ts                — NCIHC-aligned weighted rubric (single source of point deductions)
  lexicon.ts               — bilingual units/allergy/frequency lexicon + numeric token normalization
  engine.ts                — deterministic guardrails, merge, scoring, SHA-256 seal (Node)
  receipt.ts               — canonical receipt payload shared by server and browser
  presets.ts               — 4 synthetic EN↔ES encounters
  parseTranscript.ts       — plain-text (EN:/ES: blocks) + JSON transcript parser / serializer
  rateLimit.ts             — per-visitor AI rate limit (salted IP hash, Amplify backend)
  types.ts                 — shared types
migrations/
  20261229000000_create_audit_ledger.sql
  20261229120000_create_ai_rate_limit.sql
scripts/
  verify-engine.ts         — npm run verify
  e2e-local.ts             — npm run verify:e2e
docs/
  ARTICLE.md               — Builder Center article draft (500+ words, required sections)
  DEMO_VIDEO_SCRIPT.md     — <3 minute demo video script
  SUBMISSION_CHECKLIST.md  — the 7 required deliverables and where each one stands
amplify.jsonc              — Amplify Gen 3 app config (deploy block + backend)
.claude/skills/aws-amplify — the aws-amplify skill from the AWS Agent Toolkit for AWS
                             (installed with: npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify)
skills-lock.json           — lockfile written by the skills CLI (source + commit hash)
```

## Privacy & safety

- Encounter text is processed in memory per request and is **not persisted**. The optional ledger
  stores de-identified metadata only (encounter code, score, counts, SHA-256 digest).
- All bundled encounters are synthetic and contain no PHI. Second Ear is a quality-assurance and
  educational prototype: it does not provide medical advice and does not replace certified human
  interpreters or clinical supervision.
- This is a demonstration-grade prototype, not a HIPAA-certified product; production use in a
  covered entity would require a BAA, audit logging and clinical validation.

## Cost to run

On the AWS Amplify Gen 3 Basic (free) plan: hosting/compute and the managed Postgres backend
fall inside the plan's free allowances. The only usage-based cost is Bedrock: Nova Lite is
~$0.0002 per encounter audit (≈1.5k in / 0.5k out tokens at $0.06 / $0.24 per 1M tokens), so a
thousand audits cost cents. See `docs/ARTICLE.md` → "What it costs to run".

## License

**GNU Affero General Public License v3.0 (AGPL-3.0)** — see [`LICENSE`](LICENSE).
Copyright © 2026 Pranay Patel / Aegis Crest Technologies LLC.

You may use, modify and self-host Second Ear. If you run a modified version as a network service,
the AGPL requires you to publish its source under the same licence. Commercial licensing (for use
without that source-sharing obligation) is available from the copyright holder.
