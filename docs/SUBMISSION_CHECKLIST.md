# AWS Amplify Your Ideas — submission checklist (Second Ear, `#social-good`)

Source: hackathon page on builder.aws.com ("Amplify Your Ideas", projects due **15 Jan 2027**;
Gate 1 week of 18 Jan → top 100; Gate 2 week of 25 Jan → 50 finalists; revisions week of 1 Feb;
Gate 3 week of 8 Feb → 10 winners, two per category; winners week of 22 Feb).

**Status as of 29 Dec 2026** — deployed, pushed, and e2e-verified on production.

## The 8 required deliverables

| # | Requirement (official wording) | Where it stands | Owner |
|---|---|---|---|
| 1 | **Agent Toolkit** — proof the Amplify skill was installed in the AWS Agent Toolkit and used to build the app | **Done.** `.claude/skills/aws-amplify/`, `skills-lock.json` pins source + commit `bb7730ce…`. → upload a screenshot of the install output / SKILL.md in the submission form | **You** (screenshot) |
| 2 | **Amplify deployment** — web app deployed on AWS Amplify, built on the Amplify free tier | **Done.** Gen 3 app `second-ear` (us-east-1): preview + production deployed | ✓ |
| 3 | **Live app** — a working app anyone can reach at a public URL during judging | **Done.** https://second-ear.amplify.app · preview https://preview-kgen--second-ear.amplify.app — production e2e 29 Dec: 4/4 presets PASS (45 / 60 / 100 / 100), ledger OK | ✓ |
| 4 | **GitHub repo** — link to repo with app code and a README | **Done.** https://github.com/pranpatel08-web/second-ear — public, AGPL-3.0, main at `e1ffada` | ✓ |
| 5 | **Demo video** — under 3 minutes showing the app in action | **To do.** Script ready: `docs/DEMO_VIDEO_SCRIPT.md` → record, upload publicly, paste URL | **You** |
| 6 | **Article** — 500+ words: build overview; why it matters; an "aha" moment; a tip/community resource that helped; what you learned / would do differently; what it costs to run | **To do.** Draft ready: `docs/ARTICLE.md` (~1,080 words). Live URL filled in; add the video URL, then publish on Builder Center from your account | **You** |
| 7 | **Category tag** — one category tag on your project in Builder Center | **To do.** Set **`#social-good`** on the Builder Center project | **You** |
| 8 | **Original work** — app not published before | New project, first published for this hackathon; AGPL-3.0 license | ✓ |

## Open items — only four

- [ ] Record the demo video (< 3:00) with `docs/DEMO_VIDEO_SCRIPT.md`
- [ ] Upload it publicly → paste the URL into `docs/ARTICLE.md` (last line) → publish the article on Builder Center
- [ ] Create the Builder Center project: name, description, tag `#social-good`, links, Agent Toolkit screenshot
- [ ] Submit before **15 Jan 2027, 11:59 PM PT**

## Links to paste into Builder Center

- Live app: https://second-ear.amplify.app
- GitHub repo: https://github.com/pranpatel08-web/second-ear
- Preview (optional): https://preview-kgen--second-ear.amplify.app
- Demo video: _after upload_
- Article: _after publish_

## Current state notes (29 Dec 2026)

- **AI engine on the live app:** the semantic layer is **Amazon Bedrock (Nova Lite)** through the
  Amplify Bedrock integration — but the new AWS account is still under verification (quota 0,
  `ThrottlingException`). Until that clears, the app automatically falls back to a secondary model
  and the header pill reads `Hybrid: rules + fallback AI (…)`. Deterministic engine + scores are
  unaffected (e2e passes 45 / 60 / 100 / 100). Re-test Bedrock when verification completes.
- **Production env vars:** `AI_FALLBACK_BASE_URL`, `AI_FALLBACK_MODEL`, `AI_FALLBACK_API_KEY`
  (secret) are set on preview + production; `AI_HOURLY_LIMIT` = 10.
- **License:** AGPL-3.0 (history rewritten so every commit carries it).
- **Guardrails:** per-IP 10 AI audits/hour, maxOutputTokens 800, per-turn 2000 chars / total
  12000 chars.

## Judging criteria (25% each)

1. **Technical innovation & originality** — hybrid deterministic + Bedrock engine, cross-unit
   normalization, SHA-256 receipts, Amplify Gen 3 + Bedrock integration + Postgres ledger.
2. **Craft & execution** — live URL, working presets, custom transcript input, tests
   (`npm run verify`), README.
3. **Usefulness & impact** — patient safety for LEP patients; 2% → 100% QA coverage story.
4. **Creativity & storytelling** — article + video: problem first, live demo, honest "aha".

## Submit at builder.aws.com

1. In Builder Center: create the project for **Second Ear**, tag it **`#social-good`** (one tag),
   add description + links.
2. Paste: live URL, GitHub repo URL, demo video URL, article URL, Agent Toolkit proof screenshot.
3. Submit before **15 Jan 2027, 11:59 PM PT**.

## Verified deploy commands (already run — for reference)

```bash
aws amplifygen3 create --name second-ear
aws amplifygen3 integration connect bedrock --name bedrock_semantic --app second-ear --env preview --env production
aws amplifygen3 var set AI_MODEL_ID us.amazon.nova-lite-v1:0 -e preview -e production
aws amplifygen3 deploy              # preview → https://preview-kgen--second-ear.amplify.app
aws amplifygen3 deploy -e production  # → https://second-ear.amplify.app
aws amplifygen3 app edit --git . --git-branch main
```
