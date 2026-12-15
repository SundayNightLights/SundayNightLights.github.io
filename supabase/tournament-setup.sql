-- Run only in the dedicated SNL tournament Supabase project.
-- No waiver/registration data is accessed. Assign the app_metadata role from
-- the trusted dashboard/SQL editor, never from a browser or user_metadata.
begin;
create table if not exists public.snl_tournament_state (
 event_id text primary key,
 state jsonb not null default '{"names":{},"scores":{},"draws":{}}'::jsonb,
 revision bigint not null default 0 check (revision >= 0),
 updated_at timestamptz not null default now(),
 check (jsonb_typeof(state) = 'object'),
 check (octet_length(state::text) <= 100000)
);
alter table public.snl_tournament_state enable row level security;
revoke all on public.snl_tournament_state from anon, authenticated;
grant select on public.snl_tournament_state to anon, authenticated;
grant update(state,revision) on public.snl_tournament_state to authenticated;
create policy snl_public_results on public.snl_tournament_state for select to anon, authenticated using (true);
create policy snl_scorekeeper_update on public.snl_tournament_state for update to authenticated
using ((select auth.jwt()->'app_metadata'->>'snl_tournament_role') = 'scorekeeper')
with check ((select auth.jwt()->'app_metadata'->>'snl_tournament_role') = 'scorekeeper');
create function public.snl_tournament_revision_guard() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if new.revision <> old.revision + 1 then raise exception 'Invalid revision'; end if;
 new.updated_at = now(); return new;
end; $$;
create trigger snl_tournament_revision_guard before update on public.snl_tournament_state for each row execute function public.snl_tournament_revision_guard();
insert into public.snl_tournament_state(event_id) values ('holiday-2026') on conflict do nothing;
commit;
-- After creating a trusted scorekeeper account, set raw_app_meta_data.snl_tournament_role
-- to 'scorekeeper' in a trusted admin operation and sign in again.
-- Verify anon cannot update, ordinary authenticated users cannot update, and
-- the designated scorekeeper can save with the current revision before launch.
