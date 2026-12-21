begin;
-- Preserve the original version and all signed snapshots; close its submission gate.
update public.snl_holiday_2026_waiver_agreement set signing_open=false where version='SNL-Holiday-2026-v1.0';
alter table public.snl_holiday_2026_waiver_agreement
 drop constraint snl_holiday_2026_waiver_agreement_version_check,
 drop constraint snl_holiday_2026_waiver_agreement_agreement_sha256_check,
 add constraint snl_holiday_2026_waiver_agreement_version_check check (version in ('SNL-Holiday-2026-v1.0','SNL-Holiday-2026-v1.1')),
 add constraint snl_holiday_2026_waiver_agreement_agreement_sha256_check check (agreement_sha256=encode(sha256(convert_to(agreement_text,'UTF8')),'hex'));
insert into public.snl_holiday_2026_waiver_agreement(version,agreement_sha256,agreement_text,signing_open,closes_at)
select 'SNL-Holiday-2026-v1.1','26401e1262391c1983db90a5d490e3b4a2d92a9806d745ef6620fb66b901a205',$snl_waiver$PLAYER PARTICIPATION & LIABILITY WAIVER

Third Annual SNL Holiday Tournament

Markham Sports Dome

December 27–28, 2026

Version: SNL-Holiday-2026-v1.1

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

• Equipment failure, fatigue, variations in playing surfaces, unexpected environmental conditions and other foreseeable or unforeseen hazards associated with indoor softball.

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

I am signing this agreement voluntarily.$snl_waiver$,false,closes_at
from public.snl_holiday_2026_waiver_agreement where version='SNL-Holiday-2026-v1.0';
-- Create the immutable per-record snapshot from the exact version referenced in the submission.
alter table public.snl_holiday_2026_waivers alter column agreement_text drop default;
create function public.snl_holiday_2026_waiver_snapshot() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 select a.agreement_text into new.agreement_text
 from public.snl_holiday_2026_waiver_agreement a
 where a.version=new.agreement_version and a.agreement_sha256=new.agreement_sha256;
 if not found then raise exception 'Unknown waiver agreement version'; end if;
 return new;
end $$;
revoke execute on function public.snl_holiday_2026_waiver_snapshot() from public,anon,authenticated;
create trigger snl_holiday_2026_waiver_snapshot before insert on public.snl_holiday_2026_waivers for each row execute function public.snl_holiday_2026_waiver_snapshot();
commit;
