# AWS Amplify Your Ideas — submission checklist (Second Ear, `#social-good`)

Source: hackathon page on builder.aws.com ("Amplify Your Ideas", projects due **15 Jan 2027**;
Gate 1 week of 18 Jan → top 100; Gate 2 week of 25 Jan → 50 finalists; revisions week of 1 Feb;
Gate 3 week of 8 Feb → 10 winners, two per category; winners week of 22 Feb).

## The 8 required deliverables

| # | Requirement (official wording) | Where it stands | Owner |
|---|---|---|---|
| 1 | **Agent Toolkit** — proof the Amplify skill was installed in the AWS Agent Toolkit and used to build the app | **Done locally.** `.claude/skills/aws-amplify/` (installed with `npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify --agent claude-code --copy`), `skills-lock.json` pins source + commit `bb7730ce…`. The repo follows the skill's Gen 3 + Bedrock integration instructions. → take a screenshot of the terminal install output / the SKILL.md for the submission form | Me (done) + you (screenshot upload) |
| 2 | **Amplify deployment** — web app deployed on AWS Amplify, built on the Amplify free tier | **Blocked on AWS access.** `amplify.jsonc` (Gen 3), `migrations/` ready; deploy commands in README | Needs your AWS account sign-in |
| 3 | **Live app** — a working app anyone can reach at a public URL during judging | Pending deploy → paste the `Visit:` URL in README, article, submission | Me after deploy |
| 4 | **GitHub repo** — link to repo with app code and a README | **Repo written & committed locally**; push pending (GitHub token verified: `pranpatel08-web`) | Me (push) |
| 5 | **Demo video** — under 3 minutes showing the app in action | Script ready: `docs/DEMO_VIDEO_SCRIPT.md` | You record after deploy |
| 6 | **Article** — 500+ words: build overview; why it matters; an "aha" moment; a tip/community resource that helped; what you learned / would do differently; what it costs to run | Draft ready: `docs/ARTICLE.md` (~900 words, all six sections) → publish on Builder Center from your account | You publish (I can tighten on request) |
| 7 | **Category tag** — one category tag on your project in Builder Center | Set **`#social-good`** on the Builder Center project | You (in Builder Center) |
| 8 | **Original work** — app not published before | New project, first published for this hackathon; AGPL-3.0 license | — |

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
3. Submit before **15 Jan 2027, 11:59 PM PT** (check the exact timezone on the page).

## Exact AWS deploy steps (run when the AWS CLI is signed in)

```bash
aws amplifygen3 create --name second-ear
aws amplifygen3 integration connect bedrock --name bedrock_semantic --app second-ear --env preview --env production
aws amplifygen3 var set AI_MODEL_ID us.amazon.nova-lite-v1:0 -e preview -e production
aws amplifygen3 deploy            # → prints Visit: (preview URL)
aws amplifygen3 deploy -e production
aws amplifygen3 app edit --git . --git-branch main
```

## After deploy — link round-trip

- [ ] `README.md` → replace the _Live app_ placeholder with the production URL
- [ ] `docs/ARTICLE.md` → replace `_live app URL_` + `_video URL_`
- [ ] Re-run: `npm run verify`, `BASE_URL=<url> npm run verify:e2e` against the live URL
- [ ] Confirm the header pill says `Hybrid: rules + Bedrock (us.amazon.nova-lite-v1:0)` on the live URL
- [ ] Confirm the ledger panel appears and records a row after an audit
- [ ] Record video → upload → paste URL → submit
