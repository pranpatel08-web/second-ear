# Amplify skill — installation proof (Agent Toolkit for AWS)

Hackathon deliverable: *"Proof that the Amplify skill was installed in the AWS Agent Toolkit, and
used to build your app."*

## What was installed

| | |
|---|---|
| Skill | `aws-amplify` (core skill) |
| Source | `aws/agent-toolkit-for-aws` (Agent Toolkit for AWS) |
| Skill path | `skills/core-skills/aws-amplify/SKILL.md` |
| Pinned commit | `bb7730cef8b40e62e23a09333a738825964460ec` |
| Installed to | `.claude/skills/aws-amplify/` — `SKILL.md` + `references/` (98 files, copied into the repo) |
| Lockfile | `skills-lock.json` (written by the skills CLI) |

## Command used

```bash
npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify --agent claude-code --copy
```

## How the skill was used to build Second Ear

- **Amplify Gen 3 workflow** (skill: `gen2.md` vs `getting-started.md` — Gen 3 is the default):
  `amplify.jsonc` with the Next.js adapter deploy block, `aws amplifygen3 create`,
  `aws amplifygen3 deploy`, environments (`preview` / `production`), `aws amplifygen3 var set`.
- **Amazon Bedrock integration** (`integration-aws.md`):
  `aws amplifygen3 integration connect bedrock --name bedrock_semantic --app second-ear …`
  injects `BEDROCK_REGION` / `BEDROCK_MODEL_ID` and a least-privilege IAM grant; the route uses
  the skill's recommended pattern — `@ai-sdk/amazon-bedrock` with `credentialProvider:
  fromNodeProviderChain()` — and the inference-profile model id `us.amazon.nova-lite-v1:0`
  for US Regions.
- **Amplify Gen 3 backend / Postgres** (`backend-migrations-create.md`,
  `backend-auth-grants-rls.md`, `backend-endpoint.md`): `migrations/20261229000000_create_audit_ledger.sql`
  declares the table, grants and RLS policies; the app reads `AMPLIFY_BACKEND_URL` /
  `AMPLIFY_BACKEND_PUBLISHABLE_KEY` and calls the Data API `/rest/audit_ledger` with the
  `apikey` header.

## Screenshot for the submission form

Take a screenshot of either:

- the install output (above command), `skills-lock.json`, or
- `.claude/skills/aws-amplify/SKILL.md` open in an editor.
