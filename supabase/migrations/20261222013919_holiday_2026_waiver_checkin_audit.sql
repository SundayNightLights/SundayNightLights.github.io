begin;
create schema if not exists snl_waiver_private;
revoke all on schema snl_waiver_private from public,anon,authenticated;
create table public.snl_holiday_2026_waiver_audit (
 id uuid primary key default gen_random_uuid(),
 waiver_id uuid not null references public.snl_holiday_2026_waivers(id),
 action text not null check(action in ('checked_in','check_in_undone')),
 actor_id uuid not null,
 recorded_at timestamptz not null default now()
);
alter table public.snl_holiday_2026_waiver_audit enable row level security;
revoke all on public.snl_holiday_2026_waiver_audit from public,anon,authenticated;
grant select on public.snl_holiday_2026_waiver_audit to authenticated;
create policy "Dedicated waiver admins read audit" on public.snl_holiday_2026_waiver_audit for select to authenticated using ((select auth.uid()) is not null and (select auth.jwt()->'app_metadata'->>'snl_waiver_role')='admin');
create index snl_waiver_audit_record_idx on public.snl_holiday_2026_waiver_audit(waiver_id,recorded_at);
create function snl_waiver_private.record_checkin() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.checked_in is distinct from old.checked_in then
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'snl_waiver_role','') <> 'admin' then raise exception 'Not authorized for waiver check-in' using errcode='42501'; end if;
  insert into public.snl_holiday_2026_waiver_audit(waiver_id,action,actor_id)
  values(new.id,case when new.checked_in then 'checked_in' else 'check_in_undone' end,auth.uid());
 end if;
 return new;
end $$;
revoke execute on function snl_waiver_private.record_checkin() from public,anon,authenticated;
create trigger snl_waiver_audit_checkin after update of checked_in on public.snl_holiday_2026_waivers for each row execute function snl_waiver_private.record_checkin();
commit;
