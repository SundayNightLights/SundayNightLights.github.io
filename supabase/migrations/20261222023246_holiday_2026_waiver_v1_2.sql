begin;
alter table public.snl_holiday_2026_waiver_agreement
 drop constraint snl_holiday_2026_waiver_agreement_version_check,
 add constraint snl_holiday_2026_waiver_agreement_version_check check (version in ('SNL-Holiday-2026-v1.0','SNL-Holiday-2026-v1.1','SNL-Holiday-2026-v1.2'));
insert into public.snl_holiday_2026_waiver_agreement(version,agreement_sha256,agreement_text,signing_open,closes_at)
values ('SNL-Holiday-2026-v1.2','8a38105246d001a7fe6b4d793742ab7d0a940c0d8c3d814b58dd16d8b6596395',$waiver$SUNDAY NIGHT LIGHTS

Participant Waiver and Release of Liability

Third Annual Holiday Tournament

December 27–28, 2026 | Markham Sports Dome

IMPORTANT: BY SIGNING, YOU AGREE TO GIVE UP CERTAIN LEGAL RIGHTS, INCLUDING THE RIGHT TO SUE FOR NEGLIGENCE, TO THE EXTENT PERMITTED BY LAW.

1. Participation and Assumption of Risk

In consideration of being permitted to participate, I confirm that I am at least 18 years old and voluntarily accept this agreement.

I understand that indoor softball involves risks, including:

• Batted, thrown and foul balls, including balls from adjacent playing areas, and swinging, thrown or broken bats.

• Collisions, running, sliding, diving, slips, trips and falls.

• Artificial turf, seams, uneven surfaces, bases and equipment failure.

• Walls, netting, support structures, barriers, benches, bleachers, soccer goalposts and overhead obstructions.

• Restricted visibility, fatigue, dehydration, overexertion and aggravation of pre-existing injuries.

• Actions or omissions of others and other foreseeable or unforeseen hazards.

I voluntarily assume these risks, including serious injury, concussion, permanent disability or death, during games, warmups, batting practice and related authorized activities.

2. Participant Responsibilities

I agree to follow tournament rules, respect officials, use equipment responsibly and exercise reasonable care.

I am responsible for my fitness to participate, reporting known hazards, stopping participation upon suspected concussion or serious injury, and following applicable safety protocols. I may decline or stop participation if conditions appear unsafe.

3. Release of Liability

To the extent permitted by law, I release the organizers, administrators, volunteers, umpires, scorekeepers and authorized representatives of Sunday Night Lights (SNL) from claims arising from my participation.

This release includes claims for injury, disability, death, or loss of or damage to personal property resulting from their negligence or breach of duties under Ontario's Occupiers' Liability Act.

This includes alleged negligence in organization, supervision, playing-area inspection or preparation, equipment, rule enforcement, or failure to identify or warn of hazards.

4. Media and Privacy

I acknowledge that SNL publishes ordinary tournament coverage, including player names, scores, statistics, photographs and videos, subject to applicable privacy and consent requirements. Separate consent will be obtained where required. Commercial advertising or endorsements are not authorized by this agreement.

Signing records remain restricted to authorized administrators, except for lawful insurance, legal or regulatory disclosures.

Privacy inquiries: sundaynightlights416@gmail.com.

5. Acknowledgment

I confirm that I have read and understood this agreement, had an opportunity to ask questions and voluntarily accept its terms through my electronic signature.

This agreement applies only to the identified tournament and is governed by Ontario and applicable Canadian federal law. Unenforceable provisions do not invalidate remaining provisions to the extent permitted by law.

Version 1.2$waiver$,false,(select closes_at from public.snl_holiday_2026_waiver_agreement where version='SNL-Holiday-2026-v1.1'));
commit;
