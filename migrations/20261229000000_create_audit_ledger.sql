-- Second Ear — de-identified audit ledger.
--
-- Stores ONLY non-PHI audit metadata: encounter code, specialty label,
-- interpreter label, score, severity counts and the SHA-256 receipt digest.
-- Transcript text never reaches this table.
--
-- The ledger is an explicitly public demo widget: anonymous visitors (the
-- publishable key) may read the latest rows and append a row for a completed
-- audit. There is no per-user data in this table.

create table public.audit_ledger (
  id                bigint generated always as identity primary key,
  encounter_code    text not null,
  specialty         text not null,
  interpreter_label text not null,
  overall_score     integer not null check (overall_score between 0 and 100),
  pass_status       text not null check (
    pass_status in ('CERTIFIED_PASS', 'COACHING_REQUIRED', 'CRITICAL_SAFETY_FAIL')
  ),
  critical_count    integer not null default 0,
  major_count       integer not null default 0,
  minor_count       integer not null default 0,
  sha256_receipt    text not null check (sha256_receipt ~ '^[a-f0-9]{64}$'),
  engine            text not null default 'DETERMINISTIC_ONLY',
  created_at        timestamptz not null default now()
);

-- RLS is on by default for new tables; state it explicitly so the migration
-- does not depend on that default.
alter table public.audit_ledger enable row level security;

create policy "audit_ledger_select_anon" on public.audit_ledger
  for select to anon
  using (true);

create policy "audit_ledger_insert_anon" on public.audit_ledger
  for insert to anon
  with check (
    char_length(encounter_code) <= 64
    and char_length(specialty) <= 64
    and char_length(interpreter_label) <= 64
    and char_length(engine) <= 32
  );

-- A table is not reachable through the Data API until it is granted.
grant select, insert on public.audit_ledger to anon;
