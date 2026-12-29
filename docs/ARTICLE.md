# Second Ear: catching the 15 mg → 50 mg mistake before it reaches the patient

> Builder Center article draft for the AWS Amplify Your Ideas hackathon. Category: **#social-good**.
> Post from your Builder Center account; add the live app, repo and video links at the end.

---

## What I built

**Second Ear** is a quality-assurance workbench for medical interpreting. You give it a bilingual
clinical encounter — four synthetic presets are built in, or you paste your own transcript as
`EN:` / `ES:` lines — and it tells you, turn by turn, whether the interpreter preserved what was
said.

Every audit runs in three layers. First, a **deterministic guardrail engine** (plain TypeScript,
no model) normalizes numeric tokens across both languages — `15 mg` and `15 miligramos` become
the same token, `2 tablets` and `2 tabletas` become the same token — and flags anything missing
or altered: dosages, day counts, dosing frequencies, critical allergy terms. Second, an
**Amazon Bedrock** layer (Amazon Nova Lite, temperature 0) reads each turn for the things regexes
cannot see: clinical term distortions, negation reversals, interpreter role-boundary drift. (If
Bedrock is temporarily unavailable, the app falls back to a secondary model and the report header
names the engine that answered.)
Third, both layers score against one weighted **NCIHC-aligned rubric** (CRITICAL −35/−40,
MAJOR −15/−20, MINOR −5) to produce a 0–100 score, a pass status, and a per-turn quote with a
coaching note.

Then the report is **sealed with a SHA-256 receipt**. The browser re-hashes the report — turns,
findings and score — and compares. *Verify integrity* returns `VERIFIED (exit 0)`; *Simulate
tamper* edits the verdict and the verifier immediately answers `FAIL INTEGRITY (exit 1)`. An
optional Amplify Gen 3 Postgres ledger records only de-identified metadata — encounter code,
score, severity counts and the digest — never transcript text.

I built and deployed it with **AWS Amplify Gen 3** (Next.js on Amplify compute, the Bedrock
integration and a managed Postgres backend) using the **aws-amplify skill from the Agent Toolkit
for AWS**.

## Why it matters

Over 25 million people in the United States speak English less than "very well" and depend on
medical interpreters for emergency triage, informed consent and discharge instructions.
Interpreting research consistently finds errors in roughly **1 in 3 clinical encounters**, and
more than half of those errors carry potential clinical consequences.

The dangerous ones are small. In the built-in pediatric discharge scenario a clinician says
*15 mg twice a day*; the interpreter says *50 mg una vez al día*. Both the number and the
schedule moved — a 3× overdose delivered once daily. In the emergency scenario a patient says
*"soy muy alérgica a la penicilina"* and the rendering says "a bad reaction to an antibiotic":
the allergy that matters is gone.

Hospitals and Language Service Providers spot-check fewer than 2% of encounters, because manual
QA by a senior interpreter takes 20–30 minutes per session. Second Ear makes verification fast
enough to run on every session, and gives the result a receipt a compliance reviewer can keep.

## The "aha" moment

My first instinct was to hand the transcript to a language model and ask it to grade the
interpreter. It drifted: different runs, different points, and it would occasionally miss a
numeric swap because the surrounding sentence sounded fluent.

The breakthrough was splitting the problem in two. **Numbers are a safety problem; meaning is a
language problem.** Numbers, units and day counts should never depend on a model — they should
be normalized and compared deterministically, so the same input always yields the same finding.
Only then does the model come in, to look for the subtler shifts. And the receipt needed its own
contract: one canonical payload module shared by server and browser, so both hash exactly the
same bytes.

The subtlest aha: **language variation is not an error.** Our fourth preset renders "15 mg" as
"15 miligramos" and "2 tablets" as "2 tabletas" and must stay at 100/100. My first tokenizer
returned `102g` for "102 grados" — the single-letter unit `g` was matching the start of
"grados" — and flagged a perfectly good interpretation as a critical dosage error. Adding a
word-boundary check fixed it. A QA tool that cries wolf gets ignored, so the false-positive test
matters as much as the positive one.

## A tip and a resource that helped

Install the Amplify skill first:

```bash
npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify
```

It is the most current guide to **Amplify Gen 3** — `amplify.jsonc`, `aws amplifygen3 deploy`,
environments, and the Bedrock integration (`aws amplifygen3 integration connect bedrock`) which
injects `BEDROCK_REGION` / `BEDROCK_MODEL_ID` and a least-privilege IAM grant, so the app carries
no AWS keys. It also flagged the detail that saved me an hour: in US Regions, Bedrock serves
Nova through an inference profile id (`us.amazon.nova-lite-v1:0`), not the bare model id. My
call site matches the skill's recommended pattern — `@ai-sdk/amazon-bedrock` with
`fromNodeProviderChain()` — so the same code runs locally and deployed.

## What I learned and would do differently

- Write the deterministic rules as pure functions with tests from the start. The preset table
  (45 / 60 / 100 / 100) is my regression suite: `npm run verify` runs it with no network.
- The receipt is a contract. Define the canonical payload (key order included) before the UI:
  the server seals it and the browser re-computes it byte-for-byte.
- Normalize before you compare — and test the false-positive direction as hard as the
  false-negative one.
- If I did it again, I would start with the audio path: recorded sessions → Amazon Transcribe →
  the exact same audit pipeline, which is why the engine is input-agnostic. Today the workbench
  takes typed transcripts and presets; the QA core already does not care where the turns came
  from.

## What it costs to run

- **AWS Amplify Gen 3 Basic plan (free):** the Next.js app, its compute, and the managed Postgres
  backend sit inside the plan's free allowances.
- **Amazon Bedrock:** the only usage-based line. Nova Lite is $0.06 per 1M input tokens and
  $0.24 per 1M output tokens. An encounter fits ~1k input + ~0.3k output tokens — about
  **$0.0002 per audit**. A thousand audits cost around 20 cents; ten thousand around $2.
- So the evaluation month runs at **under $1** on top of the free plan.

A summary report is not a finding. Second Ear returns the quote, the point deduction, the
standard it violates and a coaching line — and a receipt anyone can re-verify.

**Try it:** https://second-ear.amplify.app · **Repo:** https://github.com/pranpatel08-web/second-ear · **Demo:** _video URL_
