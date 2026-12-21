-- Holiday 2026 production waiver records. Signing intentionally closed at release.
begin;
create table public.snl_holiday_2026_waiver_agreement (
 version text primary key check (version = 'SNL-Holiday-2026-v1.0'),
 agreement_sha256 text not null check (agreement_sha256 = '3f32a966656f3fa6d28b32225e3af7d033c5757a7d3117cdfd2ff5bfc3462440'),
 agreement_text text not null,
 signing_open boolean not null default false,
 closes_at timestamptz not null default '2026-12-29 05:00:00+00',
 unique (version, agreement_sha256)
);
insert into public.snl_holiday_2026_waiver_agreement(version,agreement_sha256,agreement_text)
values ('SNL-Holiday-2026-v1.0','3f32a966656f3fa6d28b32225e3af7d033c5757a7d3117cdfd2ff5bfc3462440',$snl_waiver$PLAYER PARTICIPATION & LIABILITY WAIVER

Third Annual SNL Holiday Tournament

Markham Sports Dome

December 27–28, 2026

Version: SNL-Holiday-2026-v1.0

1. Participant Information & Waiver Coverage

Coverage: This waiver applies only to the Third Annual SNL Holiday Tournament at Markham Sports Dome on December 27–28, 2026. It does not cover another SNL tournament or the winter league season.

I confirm that I am at least 18 years old and am voluntarily participating in softball activities organized or authorized by Sunday Night Lights (SNL).

This agreement applies to tournament games, warmups, batting practice and directly related authorized softball activities during the coverage period identified above.

2. Acknowledgment & Assumption of Risks

I understand that indoor softball involves risks that may result in serious injury, permanent disability or death.

These risks include, but are not limited to:

• Being struck by batted, thrown or foul softballs, swinging bats, thrown or accidentally released bats, or other equipment.

• Collisions with players, officials or spectators, including collisions while fielding balls or running the bases.

• Injuries from running, sliding, diving, throwing, catching, batting, fielding, warmups or other physical exertion.

• Slips, trips and falls on artificial turf, bases or other playing surfaces.

• Contact with walls, netting, barriers, benches, bleachers, soccer goalposts or other structures within or near the playing area.

• Equipment failure, fatigue, unsafe playing conditions and other foreseeable or unforeseen hazards.

Injuries may include cuts, fractures, head or facial injuries, concussions, spinal injuries and other serious or permanent harm.

I understand that some structures and equipment may be located near foul lines or in areas where players attempt to field or retrieve balls.

I voluntarily accept and assume the risks associated with participating in SNL indoor softball activities.

3. Player Responsibilities & Release of Liability

I agree to follow SNL rules, respect officials and participants, use equipment responsibly and exercise reasonable care for my safety and the safety of others.

I understand that participation is voluntary and that I may choose not to participate if I believe conditions are unsafe.

RELEASE OF LIABILITY — PLEASE READ CAREFULLY

In consideration of being permitted to participate, I agree to release Sunday Night Lights (SNL), its league officials, organizers, administrators, directors, officers, volunteers, employees and representatives acting on behalf of SNL from claims, demands, actions, damages, losses or expenses arising from my participation in covered SNL indoor softball activities, including claims involving personal injury, permanent disability, death or property loss, and claims alleging negligence by these parties, to the extent permitted by applicable law.

I understand that by signing this agreement, I may be giving up certain legal rights, including the right to bring a claim against the released parties for injuries arising from their negligence, to the extent permitted by law.

4. League Coverage, Statistics & Media

I understand that SNL operates a public website and social media channels providing regular league and tournament coverage.

This may include player names, team rosters, game results, statistics, standings, awards, trades, player features, interviews, weekly recaps, photographs, video highlights and historical league records.

I understand that I may appear in photographs or videos taken during SNL activities and that identifiable content may be published as part of ordinary league coverage, subject to applicable privacy and consent requirements.

This coverage documents SNL activities and does not imply commercial endorsement by any player. Uses outside ordinary league coverage may require separate permission.

Questions, corrections or privacy concerns: sundaynightlights416@gmail.com · Instagram: @snl_416

Personal contact information, private legal identity details and signed waiver records will not be publicly displayed. Access to these records will be restricted to authorized SNL administrators for legitimate league administration and recordkeeping.

5. Participant Acknowledgment & Signature

By signing, I confirm that:

• I have read and understand this agreement.

• I understand the risks associated with indoor softball.

• I voluntarily accept those risks.

• I understand the release of liability and its intended effect on my legal rights.

• I acknowledge SNL’s ordinary league and tournament coverage practices.

I am signing this agreement voluntarily.$snl_waiver$);
alter table public.snl_holiday_2026_waiver_agreement enable row level security;
revoke all on public.snl_holiday_2026_waiver_agreement from public, anon, authenticated;
grant select on public.snl_holiday_2026_waiver_agreement to anon, authenticated;
create policy "Public reads unsigned agreement and gate" on public.snl_holiday_2026_waiver_agreement for select to anon,authenticated using (true);

create table public.snl_holiday_2026_waivers (
 id uuid primary key,
 team_id smallint not null check (team_id between 1 and 8),
 full_name text not null check (full_name=btrim(full_name) and char_length(full_name) between 2 and 100 and full_name !~ '[[:cntrl:]]'),
 adult_confirmed boolean not null check (adult_confirmed),
 agreement_accepted boolean not null check (agreement_accepted),
 agreement_version text not null,
 agreement_sha256 text not null,
 agreement_text text not null default $snl_waiver$PLAYER PARTICIPATION & LIABILITY WAIVER

Third Annual SNL Holiday Tournament

Markham Sports Dome

December 27–28, 2026

Version: SNL-Holiday-2026-v1.0

1. Participant Information & Waiver Coverage

Coverage: This waiver applies only to the Third Annual SNL Holiday Tournament at Markham Sports Dome on December 27–28, 2026. It does not cover another SNL tournament or the winter league season.

I confirm that I am at least 18 years old and am voluntarily participating in softball activities organized or authorized by Sunday Night Lights (SNL).

This agreement applies to tournament games, warmups, batting practice and directly related authorized softball activities during the coverage period identified above.

2. Acknowledgment & Assumption of Risks

I understand that indoor softball involves risks that may result in serious injury, permanent disability or death.

These risks include, but are not limited to:

• Being struck by batted, thrown or foul softballs, swinging bats, thrown or accidentally released bats, or other equipment.

• Collisions with players, officials or spectators, including collisions while fielding balls or running the bases.

• Injuries from running, sliding, diving, throwing, catching, batting, fielding, warmups or other physical exertion.

• Slips, trips and falls on artificial turf, bases or other playing surfaces.

• Contact with walls, netting, barriers, benches, bleachers, soccer goalposts or other structures within or near the playing area.

• Equipment failure, fatigue, unsafe playing conditions and other foreseeable or unforeseen hazards.

Injuries may include cuts, fractures, head or facial injuries, concussions, spinal injuries and other serious or permanent harm.

I understand that some structures and equipment may be located near foul lines or in areas where players attempt to field or retrieve balls.

I voluntarily accept and assume the risks associated with participating in SNL indoor softball activities.

3. Player Responsibilities & Release of Liability

I agree to follow SNL rules, respect officials and participants, use equipment responsibly and exercise reasonable care for my safety and the safety of others.

I understand that participation is voluntary and that I may choose not to participate if I believe conditions are unsafe.

RELEASE OF LIABILITY — PLEASE READ CAREFULLY

In consideration of being permitted to participate, I agree to release Sunday Night Lights (SNL), its league officials, organizers, administrators, directors, officers, volunteers, employees and representatives acting on behalf of SNL from claims, demands, actions, damages, losses or expenses arising from my participation in covered SNL indoor softball activities, including claims involving personal injury, permanent disability, death or property loss, and claims alleging negligence by these parties, to the extent permitted by applicable law.

I understand that by signing this agreement, I may be giving up certain legal rights, including the right to bring a claim against the released parties for injuries arising from their negligence, to the extent permitted by law.

4. League Coverage, Statistics & Media

I understand that SNL operates a public website and social media channels providing regular league and tournament coverage.

This may include player names, team rosters, game results, statistics, standings, awards, trades, player features, interviews, weekly recaps, photographs, video highlights and historical league records.

I understand that I may appear in photographs or videos taken during SNL activities and that identifiable content may be published as part of ordinary league coverage, subject to applicable privacy and consent requirements.

This coverage documents SNL activities and does not imply commercial endorsement by any player. Uses outside ordinary league coverage may require separate permission.

Questions, corrections or privacy concerns: sundaynightlights416@gmail.com · Instagram: @snl_416

Personal contact information, private legal identity details and signed waiver records will not be publicly displayed. Access to these records will be restricted to authorized SNL administrators for legitimate league administration and recordkeeping.

5. Participant Acknowledgment & Signature

By signing, I confirm that:

• I have read and understand this agreement.

• I understand the risks associated with indoor softball.

• I voluntarily accept those risks.

• I understand the release of liability and its intended effect on my legal rights.

• I acknowledge SNL’s ordinary league and tournament coverage practices.

I am signing this agreement voluntarily.$snl_waiver$,
 signature_type text not null check (signature_type in ('drawn','typed')),
 signature_value text not null check (
 (signature_type='typed' and signature_value=full_name)
 or (signature_type='drawn' and char_length(signature_value) between 180 and 200000 and signature_value ~ '^data:image/png;base64,[A-Za-z0-9+/]+={0,2}$')
 ),
 submitted_at timestamptz not null default now(),
 checked_in boolean not null default false,
 checked_in_at timestamptz,
 checked_in_by uuid,
 foreign key (agreement_version,agreement_sha256) references public.snl_holiday_2026_waiver_agreement(version,agreement_sha256)
);
comment on table public.snl_holiday_2026_waivers is 'Private signed records; separate from fictional demo records. No public reads; only dedicated waiver administrators can read or check in.';
alter table public.snl_holiday_2026_waivers enable row level security;
revoke all on public.snl_holiday_2026_waivers from public, anon, authenticated;
grant insert(id,team_id,full_name,adult_confirmed,agreement_accepted,agreement_version,agreement_sha256,signature_type,signature_value) on public.snl_holiday_2026_waivers to anon;
grant select on public.snl_holiday_2026_waivers to authenticated;
grant update(checked_in) on public.snl_holiday_2026_waivers to authenticated;
create policy "Unsigned public players submit only while open" on public.snl_holiday_2026_waivers for insert to anon with check (
 adult_confirmed and agreement_accepted and not checked_in and checked_in_at is null and checked_in_by is null
 and exists(select 1 from public.snl_holiday_2026_waiver_agreement a where a.version=agreement_version and a.agreement_sha256=snl_holiday_2026_waivers.agreement_sha256 and a.agreement_text=snl_holiday_2026_waivers.agreement_text and a.signing_open and now()<a.closes_at)
);
create policy "Dedicated waiver admins read" on public.snl_holiday_2026_waivers for select to authenticated using (
 (select auth.uid()) is not null and (select auth.jwt()->'app_metadata'->>'snl_waiver_role')='admin'
);
create policy "Dedicated waiver admins check in" on public.snl_holiday_2026_waivers for update to authenticated using (
 (select auth.uid()) is not null and (select auth.jwt()->'app_metadata'->>'snl_waiver_role')='admin'
) with check (
 (select auth.uid()) is not null and (select auth.jwt()->'app_metadata'->>'snl_waiver_role')='admin'
);
create function public.snl_holiday_2026_waiver_checkin_stamp() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if new.checked_in is distinct from old.checked_in then
  new.checked_in_at=case when new.checked_in then now() else null end;
  new.checked_in_by=case when new.checked_in then auth.uid() else null end;
 end if;
 return new;
end $$;
revoke execute on function public.snl_holiday_2026_waiver_checkin_stamp() from public,anon,authenticated;
create trigger snl_holiday_2026_waiver_checkin_stamp before update on public.snl_holiday_2026_waivers for each row execute function public.snl_holiday_2026_waiver_checkin_stamp();
create index snl_holiday_2026_waiver_team_idx on public.snl_holiday_2026_waivers(team_id,submitted_at);
commit;
