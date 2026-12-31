# Second Ear — demo video script (target 2:30, hard limit 3:00)

Record 1080p, browser at ~1440 px wide, dark UI visible. Record the live AWS Amplify URL.
Keep the live call/demo on screen from the first seconds.

**Engine state (31 Dec):** Bedrock is still quota-blocked on the AWS account (under verification), so
the live app currently shows the pill `Hybrid: rules + fallback AI (gemini-3.5-flash-lite)`. If
verification completes before recording, the pill reads `Hybrid: rules + Bedrock
(us.amazon.nova-lite-v1:0)` again. Check the pill on the live URL the day you record, and say only
what the screen shows. Recording, editing and upload steps: `docs/VIDEO_RECORDING_GUIDE.md`.

---

## [0:00 – 0:20] Problem + title (screen: the live app, preset ENC-PED-001 already scored)

> "In US healthcare, one in three medical-interpreter encounters contains an error — and
> hospitals can only manually QA two percent of them. A flipped dose or a dropped allergy can
> hurt a patient before anyone notices.
> This is **Second Ear**, built for the AWS Amplify Your Ideas hackathon under **#social-good**:
> verifiable quality assurance for English–Spanish medical interpreting, sealed with a SHA-256
> receipt."

## [0:20 – 0:55] Live demo 1 — catching a pediatric dosage + frequency error

Click **ENC-PED-001**. (The audit auto-runs: deterministic rules + the AI semantic layer — the header pill names the model that answered.)

> "Let's run the pediatric discharge scenario. Turn 3: the clinician says **15 mg twice a day**.
> Look at the interpreter's rendering: **50 mg una vez al día**.
> Second Ear's deterministic guardrails normalized both sides and immediately flagged the
> dosage mismatch — 35 points — and the frequency change — 20 points. That drops the score to
> **45 out of 100, Critical Safety Fail**, with highlighted tokens, a quoted quote and a
> coaching tip for the interpreter."

## [0:55 – 1:25] Live demo 2 — dropped allergy, clean pass, unit-alias robustness

Click **ENC-ER-002** → then **ENC-CARD-003** → then **ENC-GER-004** (briefly).

> "Next, emergency triage. The patient says *'soy muy alérgica a la penicilina'* — the rendering
> says only 'an antibiotic'. Second Ear catches the dropped penicillin allergy: 60 out of 100,
> Critical Safety Fail.
> A clean cardiology discharge keeps everything verbatim: **100 out of 100, Certified Pass**.
> And language variation is not an error: in the geriatric scenario '15 mg' is rendered '15
> miligramos' and '2 tablets' as '2 tabletas' — our unit-alias normalization recognizes both
> and the encounter stays at a clean 100."

## [1:25 – 2:00] The "aha" — tamper-evident SHA-256 receipt

Scroll to the **Cryptographic QA receipt** panel (right column).

> "A QA score is only useful if you can trust it. Every Second Ear report is sealed with a
> SHA-256 digest over the turns, findings and score.
> Click **Verify integrity** — the browser re-computes the hash and returns **VERIFIED, exit 0**.
> Now click **Simulate tamper** — someone tries to turn that failing report into a passing
> 100. The digest no longer matches, and the verifier immediately rejects it: **FAIL INTEGRITY,
> exit 1**."

## [2:00 – 2:20] Bring your own transcript

Open **Paste custom transcript**, show the two-line `EN:` / `ES:` format (pre-filled), change a
dose, click **Run custom QA audit** → new scorecard + receipt.

> "It isn't limited to presets — paste your own bilingual transcript, two lines per turn, and
> Second Ear runs the same pipeline: deterministic guardrails first, the semantic AI layer
> second."

## [2:20 – 2:45] Architecture + close

Show the architecture slide (or the page header pills).

> "Under the hood: Next.js on **AWS Amplify Gen 3** with the **aws-amplify skill from the Agent
> Toolkit for AWS**; the semantic layer runs through Amplify's **Bedrock** integration — Amazon
> Nova Lite at temperature zero, no keys in the app. The pill in the header shows which AI
> answered: today the fallback model while our new AWS account's Bedrock quota is being verified,
> and Bedrock is tried first on every audit. An Amplify backend Postgres ledger keeps only
> de-identified audit metadata — never transcript text.
> Everything runs on the Amplify free tier — about two hundredths of a cent per audit.
> Second Ear: it catches the mistakes a summary misses. Try it at the link below."

---

### Recording checklist

- [ ] Start on the live URL with preset 1 already scored (judges see it working in the first seconds).
- [ ] Show the AI-engine pill in the results header — it reads "Hybrid: rules + Bedrock (us.amazon.nova-lite-v1:0)" when Bedrock runs, or "Hybrid: rules + fallback AI (…)" while Bedrock is quota-blocked. Say only what the screen shows.
- [ ] Verify integrity → VERIFIED; Simulate tamper → FAIL INTEGRITY.
- [ ] Click through all four presets (scores: 45, 60, 100, 100).
- [ ] Custom transcript run (score 65/100 with 10 mg → 40 mg example).
- [ ] Keep under 3:00 total; upload to YouTube (public/unlisted) and paste the URL in the submission.
