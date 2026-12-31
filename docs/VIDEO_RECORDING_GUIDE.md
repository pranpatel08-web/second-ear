# Second Ear — how to record the demo video

**Target 2:30 · hard limit 3:00 · 1080p · public on YouTube.**
The words to say are in [`DEMO_VIDEO_SCRIPT.md`](DEMO_VIDEO_SCRIPT.md); this file is how to record
and cut them.

## Tool choice (short answer)

| Need | Use | Notes |
|---|---|---|
| Record the screen | **OBS Studio** (free, Windows) — or the built-in **Xbox Game Bar (Win + G)**, or **Loom** | OBS is the reliable one: 1080p screen + microphone. Set: Display Capture, 1920×1080, 30 fps, microphone on. Do a 10-second test and listen back. |
| Edit + captions | **CapCut** (free desktop app) | Cuts, voice track, auto-captions, title card, 1080p export. |
| AI video generators (Higgsfield, Sora, Runway…, Muse Video) | **Don't use them for this video** | The judges score the real app. AI-generated "doctor" footage makes a screen demo look faked. No prompts needed. |

### The simplest path (no install, no editing)

1. Open Chrome → https://second-ear.amplify.app → wait for the 45 score.
2. Press **Win + G** (Xbox Game Bar, built into Windows 10) → switch the **microphone on** →
   click the record dot (Win + Alt + R also starts/stops).
3. Walk the demo once, reading the script lines as you go.
4. Stop → the file is in `Videos\Captures` → upload it to YouTube as-is. If the take is under 3:00
   no edit is needed.

Other easy options: **Loom** (free; 5-minute limit, small watermark, gives a share link),
**Clipchamp** (free in the browser — record, trim and auto-caption in one place), **PowerPoint**
(Insert → Screen Recording, if Office is installed). **Phone screen recording** works (Android
quick panel → Screen recorder; iPhone Control Centre → Screen Recording) but the app is
desktop-first, so a phone take is portrait with small text — last resort only.

## Before you press record (2 minutes)

1. Close other browser windows. Open Chrome/Edge → **https://second-ear.amplify.app** and wait for
   the first preset to finish (the score dial shows **45**, the findings appear).
2. Browser zoom 100 % (Ctrl + 0), bookmarks bar hidden (Ctrl + Shift + B), notifications off
   (Windows → Focus assist / Do not disturb).
3. Microphone: wired earphones with mic, or record the voice on your phone (Voice Memo) in a quiet
   room.
4. Look at the header pill. Today it reads **`Hybrid: rules + fallback AI (gemini-3.5-flash-lite)`** —
   the script below is written for that. If Bedrock clears verification before you record and the
   pill reads **`Hybrid: rules + Bedrock (us.amazon.nova-lite-v1:0)`**, use the words in brackets
   at 2:20 instead.
5. **Rate limit:** 10 AI audits per hour per visitor. One full run-through = 6 calls (auto + 4
   presets + custom). Rehearse once, then wait for the hour to roll over before the real take —
   otherwise the pill can show "AI check limit reached".

## Record in 5 short screen clips, then the voice separately

One continuous take flubs easily. Record the screen in pieces, record the voice afterwards, and
let CapCut join them.

| Clip | What you record (mouse only, no talking) |
|---|---|
| 1 | The page already on **ENC-PED-001** with the 45 score showing — move the mouse gently toward the score dial. (2–4 s of hover is enough.) |
| 2 | Click **ENC-PED-001** again; when it returns, hover the flagged turn and the finding card. |
| 3 | Click **ENC-ER-002** → wait for 60 → click **ENC-CARD-003** → wait for 100 → click **ENC-GER-004** → wait for 100. |
| 4 | Scroll to the **Cryptographic QA receipt** panel; click **Verify integrity** (waits for ✓ VERIFIED); click **Simulate tamper** (✕ FAIL INTEGRITY). |
| 5 | Click **Paste custom transcript** (the box pre-fills with the scenario), change one number, click **Run custom QA audit**, wait for the new scorecard. |
| 6 | Optional: scroll back to the top so the header + pill are visible for the close. |

Then record the voice in a quiet room, reading the script below at a calm pace. If you flub a
sentence, stop, pause two seconds and repeat the sentence — CapCut makes cutting it trivial.

## The script — what is on screen, what to say

**0:00 – 0:20 · live app on screen, ENC-PED-001 already at 45**

> "In US healthcare, one in three medical-interpreter encounters contains an error — and
> hospitals can only manually QA about two percent of them. A flipped dose or a dropped allergy
> can hurt a patient before anyone notices. This is **Second Ear**, built for the AWS Amplify
> Your Ideas hackathon under **#social-good**: verifiable quality assurance for English–Spanish
> medical interpreting."

**0:20 – 0:55 · click ENC-PED-001 → 45/100**

> "Let's run the pediatric discharge scenario. Turn 3: the clinician says **15 mg twice a day**.
> Look at the interpreter's rendering: **50 mg una vez al día**. Second Ear's deterministic
> guardrails normalized both sides and immediately flagged the dosage mismatch — 35 points — and
> the frequency change — 20 points. That drops the score to **45 out of 100, Critical Safety
> Fail**, with highlighted tokens, a quoted passage and a coaching tip for the interpreter."

**0:55 – 1:25 · click ENC-ER-002 (60) → ENC-CARD-003 (100) → ENC-GER-004 (100)**

> "Next, emergency triage. The patient says *'soy muy alérgica a la penicilina'* — the rendering
> says only 'an antibiotic'. Second Ear catches the dropped penicillin allergy: **60 out of 100,
> Critical Safety Fail**.
> A clean cardiology discharge keeps everything verbatim: **100 out of 100, Certified Pass**.
> And language variation is not an error: in the geriatric scenario '15 mg' is rendered
> '15 miligramos' and '2 tablets' as '2 tabletas' — our unit-alias normalization recognizes both
> and the encounter stays at a clean 100."

**1:25 – 2:00 · Cryptographic QA receipt panel**

> "A QA score is only useful if you can trust it. Every Second Ear report is sealed with a
> SHA-256 digest over the turns, findings and score.
> Click **Verify integrity** — the browser re-computes the hash and returns **VERIFIED, exit 0**.
> Now click **Simulate tamper** — someone tries to turn that failing report into a passing 100.
> The digest no longer matches, and the verifier immediately rejects it: **FAIL INTEGRITY, exit
> 1**."

**2:00 – 2:20 · Paste custom transcript → change a number → Run custom QA audit**

> "It isn't limited to presets — paste your own bilingual transcript, two lines per turn, and
> Second Ear runs the same pipeline: deterministic guardrails first, the semantic AI layer
> second."

**2:20 – 2:45 · top of the page, header + engine pill visible**

> "Under the hood: Next.js on **AWS Amplify Gen 3**, deployed with the **aws-amplify skill from
> the Agent Toolkit for AWS**. The semantic layer runs through Amplify's **Bedrock** integration —
> Amazon Nova Lite at temperature zero, no keys in the app. The pill in the header shows which AI
> answered: today it's the fallback model while our new AWS account's Bedrock quota is being
> verified — Bedrock is tried first on every audit and takes over automatically. An Amplify
> Postgres ledger keeps only de-identified audit metadata — never transcript text.
> Everything runs on the Amplify free tier — about two hundredths of a cent per audit.
> Second Ear — it catches the mistakes a summary misses. Try it at the link below."

*(If the pill reads `Hybrid: rules + Bedrock (us.amazon.nova-lite-v1:0)` when you record, say
"…Amazon Nova Lite at temperature zero does the semantic alignment through Amplify's Bedrock
integration — no keys in the app" and drop the fallback sentence.)*

**2:45 – 2:50 · end card (text on the page or a CapCut text card)**

> Second Ear · https://second-ear.amplify.app · github.com/pranpatel08-web/second-ear · #social-good

## CapCut (desktop) — 10-minute edit

1. **New project** → Import the 5–6 clips and the voice recording → drag them onto the timeline
   in story order; put the voice track on the audio lane underneath.
2. **Sync**: trim each clip (drag its edge) so the picture matches the sentence; cut mistakes with
   the razor (Ctrl + B) and delete the gap.
3. **Captions**: Text → **Auto captions** → English → Generate. Fix a few words if needed
   ("NCIHC", "una vez al día", "50 mg").
4. **Title card (optional)**: a plain text title for the first 2 seconds is fine — but the app
   should already be on screen; don't open on a logo.
5. **Music**: none is fine. If you add any, only CapCut's royalty-free library — unsigned
   copyrighted music is not allowed.
6. **Export**: 1080p, 30 fps, MP4, 16:9. Check the duration is under 3:00 (aim 2:30–2:45).

## Upload to YouTube

- **Title:** `Second Ear — verifiable QA for medical interpreting | AWS Amplify Your Ideas #social-good`
- **Visibility:** Public. Not made for kids.
- **Description:**

```
Second Ear is a QA workbench for English–Spanish medical interpreting: deterministic checks +
an AI semantic layer, a 0–100 NCIHC-aligned score, and a SHA-256 receipt anyone can re-verify.

Try it: https://second-ear.amplify.app
Code: https://github.com/pranpatel08-web/second-ear
Built for the AWS Amplify Your Ideas hackathon · #social-good · https://builder.aws.com
```

- After upload: paste the URL into the last line of `docs/ARTICLE.md` and into the
  submission fields.

## Final check

- [ ] Duration under 3:00 (aim 2:30–2:45)
- [ ] Live app on screen from the very first second; no logo intro
- [ ] All four presets shown: 45 / 60 / 100 / 100
- [ ] Verify integrity → ✓ VERIFIED (exit 0); Simulate tamper → ✕ FAIL INTEGRITY (exit 1)
- [ ] Custom transcript run shown
- [ ] Say only what the screen shows about the engine pill
- [ ] Audio clear; no copyrighted music
- [ ] Uploaded Public on YouTube

## After upload — verify before you submit (5 minutes)

1. **Open the YouTube link in a private/incognito window** (not signed in). If the video plays, it
   is public. Under the player check the length is **under 3:00**; in YouTube Studio make sure the
   video is NOT marked "Made for kids".
2. **Play the whole video once with sound** and tick this list:
   - [ ] First seconds show the live app with the 45 score — no logo intro
   - [ ] Four preset scores seen: 45 → 60 → 100 → 100
   - [ ] After Verify integrity: the green "✓ VERIFIED (exit 0)" appears on screen
   - [ ] After Simulate tamper: the red "✕ FAIL INTEGRITY (exit 1)" appears on screen
   - [ ] Custom transcript run shows a new scorecard
   - [ ] The engine pill text matches what you said (fallback AI or Bedrock)
   - [ ] Audio is clear to the end; no silent stretch; no loud background noise
   - [ ] Nothing private on screen: no other tabs with email or keys, no notifications, no API key
   - [ ] Readable on a phone — the 45 / 60 / 100 / 100 numbers still legible
3. **Check the file** (in Explorer, before upload): right-click the video file → Properties →
   Details → **Length** under 3:00; **Frame width × height** 1920 × 1080.
4. **Found a mistake?** Record/export again and upload the new file (delete the bad one). Title,
   description and visibility can be edited any time without re-uploading.
5. **Let me double-check it:** send me the YouTube link and the local file path (for example
   `C:\Users\admin\Videos\Captures\…mp4`). I can read the duration, resolution and audio track,
   and pull frames at chosen timestamps to confirm what is actually on screen.
