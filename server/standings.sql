-- Run only in the standalone Baseball project.
begin;
create table if not exists public.slb_standings (
  id text primary key check (id ~ '^[a-f0-9]{16}$'),
  name text not null check (char_length(name) between 2 and 20),
  avatar smallint not null check (avatar between 0 and 49),
  rating integer not null,
  w integer not null check (w >= 0),
  l integer not null check (l >= 0),
  totals jsonb not null default '{}' check (jsonb_typeof(totals) = 'object'),
  history jsonb not null default '[]' check (jsonb_typeof(history) = 'array' and jsonb_array_length(history) <= 50)
);
alter table public.slb_standings enable row level security;
revoke all on public.slb_standings from public, anon, authenticated;
grant select, insert, update on public.slb_standings to service_role;
commit;
