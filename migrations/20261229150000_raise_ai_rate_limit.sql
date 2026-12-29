-- Second Ear — raise the per-visitor AI rate limit from 5 to 10 per hour and
-- record it on the table itself (comment only, no schema change).
--
-- 10/hour leaves a judge room for the auto-audit on page load, all four
-- presets and several custom transcripts without seeing "limit reached".

comment on table public.ai_rate_limit is
  'One row per Bedrock-backed audit call (salted IP hash only). The app allows 10 AI-backed audits per visitor per hour; further requests still get the deterministic guardrail score, just not the LLM pass.';
