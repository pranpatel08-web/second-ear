-- Second Ear — per-visitor AI rate limit (guardrail for the public demo URL).
--
-- One row per Bedrock semantic-check call, keyed by a salted SHA-256 hash of
-- the visitor's IP address (never the raw address, never any transcript text).
-- The app allows 5 AI-backed audits per visitor per hour; further requests
-- still get the deterministic guardrail score, just not the LLM pass.
--
-- Like the ledger, this is a public demo table: the publishable key (anon)
-- may read and append rows. There is no personal data in it.

create table public.ai_rate_limit (
  id          bigint generated always as identity primary key,
  client_hash text not null check (client_hash ~ '^[a-f0-9]{16,64}$'),
  created_at  timestamptz not null default now()
);

create index ai_rate_limit_client_created_idx
  on public.ai_rate_limit (client_hash, created_at desc);

alter table public.ai_rate_limit enable row level security;

create policy "ai_rate_limit_select_anon" on public.ai_rate_limit
  for select to anon
  using (true);

create policy "ai_rate_limit_insert_anon" on public.ai_rate_limit
  for insert to anon
  with check (char_length(client_hash) <= 64);

grant select, insert on public.ai_rate_limit to anon;
