# Second Ear — demo video script (target 2:30, hard limit 3:00)

Record the live app: https://second-ear.amplify.app — 1080p, browser full screen. How to record,
edit and upload: `docs/VIDEO_RECORDING_GUIDE.md`.

## How to read this script

- **DO** = what you do on screen (click, scroll, wait). **Do not say these lines.**
- **SAY** = the words you speak aloud. Words in **bold** inside a SAY line are only emphasis — say
  them normally; never read the asterisks or the quote marks.
- **SHOW** = text that is on the screen (a button label, an end card). Not spoken.
- One section = one clip. Record it, stop, breathe, next.

**Engine state (31 Dec):** Bedrock is still quota-blocked on the AWS account (under verification),
so the live app shows the pill `Hybrid: rules + fallback AI (gemini-3.5-flash-lite)`. If verification
completes before recording, the pill reads `Hybrid: rules + Bedrock (us.amazon.nova-lite-v1:0)` —
in the 2:20 section say the bracketed line instead. Check the pill on the live URL the day you
record and say only what the screen shows.

---

## [0:00 – 0:20] Cold open — problem + title

**DO** — Open https://second-ear.amplify.app. Wait until the first preset has finished: the dial
shows **45**. Don't click yet; move the mouse slightly.

**SAY**
> In US healthcare, one in three medical-interpreter encounters contains an error — and
> hospitals can only manually QA two percent of them. A flipped dose or a dropped allergy can
> hurt a patient before anyone notices. This is **Second Ear**, built for the AWS Amplify Your
> Ideas hackathon under **#social-good**: verifiable quality assurance for English–Spanish
> medical interpreting, sealed with a SHA-256 receipt.

## [0:20 – 0:55] Live demo 1 — pediatric dosage + frequency error

**DO** — Click the **ENC-PED-001** card (it re-runs and lands back on 45). Hover the flagged
turn and the finding card.

**SAY**
> Let's run the pediatric discharge scenario. Turn 3: the clinician says **15 mg twice a day**.
> Look at the interpreter's rendering: **50 mg una vez al día**. Second Ear's deterministic
> guardrails normalized both sides and immediately flagged the dosage mismatch — 35 points — and
> the frequency change — 20 points. That drops the score to **45 out of 100, Critical Safety
> Fail**, with highlighted tokens, a quoted passage and a coaching tip for the interpreter.

## [0:55 – 1:25] Live demo 2 — dropped allergy, clean pass, unit aliases

**DO** — Click **ENC-ER-002** → wait for **60**. Click **ENC-CARD-003** → wait for **100**. Click
**ENC-GER-004** → wait for **100**.

**SAY**
> Next, emergency triage. The patient says 'soy muy alérgica a la penicilina' — the rendering
> says only 'an antibiotic'. Second Ear catches the dropped penicillin allergy: 60 out of 100,
> Critical Safety Fail. A clean cardiology discharge keeps everything verbatim: **100 out of 100,
> Certified Pass**. And language variation is not an error: in the geriatric scenario '15 mg' is
> rendered '15 miligramos' and '2 tablets' as '2 tabletas' — our unit-alias normalization
> recognizes both and the encounter stays at a clean 100.

## [1:25 – 2:00] The "aha" — the SHA-256 receipt

**DO** — Scroll down to the **Cryptographic QA receipt** panel.

**SAY**
> A QA score is only useful if you can trust it. Every Second Ear report is sealed with a
> SHA-256 digest over the turns, findings and score.

**DO** — Click **Verify integrity**; wait for the green line ✓ VERIFIED (exit 0).

**SAY**
> Verify integrity — the browser re-computes the hash and returns **VERIFIED, exit 0**.

**DO** — Click **Simulate tamper**; wait for the red line ✕ FAIL INTEGRITY (exit 1).

**SAY**
> Now Simulate tamper — someone tries to turn that failing report into a passing 100. The
> digest no longer matches, and the verifier immediately rejects it: **FAIL INTEGRITY, exit 1**.

## [2:00 – 2:20] Bring your own transcript

**DO** — Click **Paste custom transcript** (the box pre-fills with the scenario you last ran, in
`EN:` / `ES:` lines). Change one number in the text. Click **Run custom QA audit**; wait for the
new scorecard + receipt.

**SAY**
> It isn't limited to presets — paste your own bilingual transcript, two lines per turn, and
> Second Ear runs the same pipeline: deterministic guardrails first, the semantic AI layer
> second.

## [2:20 – 2:45] Architecture + close

**DO** — Scroll back to the top of the page so the header and the engine pill are visible.

**SAY**
> Under the hood: Next.js on **AWS Amplify Gen 3** with the **aws-amplify skill from the Agent
> Toolkit for AWS**; the semantic layer runs through Amplify's **Bedrock** integration — Amazon
> Nova Lite at temperature zero, no keys in the app. The pill in the header shows which AI
> answered: today the fallback model while our new AWS account's Bedrock quota is being verified,
> and Bedrock is tried first on every audit. An Amplify backend Postgres ledger keeps only
> de-identified audit metadata — never transcript text. Everything runs on the Amplify free
> tier — about two hundredths of a cent per audit. Second Ear: it catches the mistakes a summary
> misses. Try it at the link below.

*(If the pill reads `Hybrid: rules + Bedrock (us.amazon.nova-lite-v1:0)` when you record, say:
"…Amazon Nova Lite at temperature zero does the semantic alignment through Amplify's Bedrock
integration — no keys in the app", and drop the fallback sentence.)*

**SHOW** — End card (CapCut text card, or just leave the page header on screen):
`Second Ear · https://second-ear.amplify.app · github.com/pranpatel08-web/second-ear · #social-good`

---

### Recording checklist

- [ ] Start on the live URL with preset 1 already scored (the app is on screen in the first seconds).
- [ ] Show the engine pill in the header — "Hybrid: rules + Bedrock (us.amazon.nova-lite-v1:0)" when Bedrock runs, or "Hybrid: rules + fallback AI (gemini-3.5-flash-lite)" while Bedrock is quota-blocked. Say only what the screen shows.
- [ ] Verify integrity → ✓ VERIFIED (exit 0); Simulate tamper → ✕ FAIL INTEGRITY (exit 1).
- [ ] All four presets: 45 → 60 → 100 → 100.
- [ ] Custom transcript run shows a new scorecard + receipt.
- [ ] Under 3:00 total; upload to YouTube (public) and paste the URL in the submission.
