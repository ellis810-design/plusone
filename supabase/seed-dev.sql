-- PlusOne dev seed (Day 4).
-- Run AFTER supabase/schema.sql is live and AFTER you have signed in
-- once so an auth.users row exists for your email.
--
-- HOW TO USE:
--   1. Sign in to the app once with your email (magic link).
--   2. Complete the handle/display-name step.
--   3. In Supabase SQL editor, paste this whole file.
--   4. Replace the SEED_HANDLE value below with your own handle.
--   5. Run.
--
-- The script:
--   * inserts 5 fake other-user profiles (for invitee picker + recent +1s)
--   * grants you 312 sparks via the ledger
--   * gives you Graces=11, Aura=9, Echoes=7 by inserting reviews from
--     the fake hosts
--   * inserts 3 completed events you've attended with endorsements

do $$
declare
  me_handle text := 'YOUR_HANDLE_HERE';
  me uuid;
  lawrence uuid := gen_random_uuid();
  maya uuid := gen_random_uuid();
  devon uuid := gen_random_uuid();
  sofia uuid := gen_random_uuid();
  trey uuid := gen_random_uuid();
  ev_gala uuid := gen_random_uuid();
  ev_chef uuid := gen_random_uuid();
  ev_ai uuid := gen_random_uuid();
  ev_jazz uuid := gen_random_uuid();
  ev_pitch uuid := gen_random_uuid();
  inv_gala uuid := gen_random_uuid();
  inv_chef uuid := gen_random_uuid();
  inv_ai uuid := gen_random_uuid();
begin
  select id into me from profiles where handle = me_handle;
  if me is null then
    raise exception 'No profile found for handle %. Sign in and complete profile first.', me_handle;
  end if;

  -- Fake other profiles. ON CONFLICT skips re-inserts so the script is
  -- idempotent.
  insert into profiles (id, handle, display_name, city, sparks_total, bio)
  values
    (lawrence, 'lawrencen', 'Lawrence N.', 'Atlanta', 480, 'Investor, foodie, host.'),
    (maya,     'mayak',     'Maya K.',    'Atlanta', 220, 'Chef. Wine before answers.'),
    (devon,    'devonr',    'Devon R.',   'Atlanta', 640, 'Builds things, hosts things.'),
    (sofia,    'sofiav',    'Sofia V.',   'Atlanta', 95,  null),
    (trey,     'treyb',     'Trey B.',    'Atlanta', 305, null)
  on conflict (handle) do nothing;

  -- Pull the real IDs back in case ON CONFLICT skipped — keep handles unique.
  select id into lawrence from profiles where handle = 'lawrencen';
  select id into maya     from profiles where handle = 'mayak';
  select id into devon    from profiles where handle = 'devonr';
  select id into sofia    from profiles where handle = 'sofiav';
  select id into trey     from profiles where handle = 'treyb';

  -- 5 events hosted by the fakes.
  insert into events (id, host_id, event_type, title, description, plus_one_note, category, event_date, event_time, location_name, vibes, gradient_index, attendees_estimate, status)
  values
    (ev_gala, lawrence, 'plus_one', 'Atlanta Tech Gala 2026', 'Annual celebration of Atlanta tech.', 'Plus-one canceled — looking for someone in tech.', 'gala',       '2026-03-22', '7:00 PM',  'The Gathering Spot',   array['🥂 Open Bar','🎷 Live Music'],   1, 247, 'completed'),
    (ev_chef, maya,     'plus_one', 'Chef’s Table at Bacchanalia', 'Twelve-person chef’s table.', 'Foodies preferred.', 'dinner',         '2026-03-15', '8:30 PM',  'Bacchanalia',          array['🍷 Wine Pairing','👨‍🍳 Private Chef'], 0, 12,  'completed'),
    (ev_ai,   devon,    'plus_one', 'Women in AI VIP After Party', 'Intimate rooftop after-party.', 'I''m a speaker.', 'networking',                                              '2026-03-28', '9:00 PM',  'Ponce City Market',    array['🌃 Rooftop','🤖 AI Leaders'],     2, 85,  'completed'),
    (ev_jazz, sofia,    'plus_one', 'Rooftop Jazz & Wine Night', 'Curated jazz + natural wines.', 'Chill night out.',  'dinner',                                                  '2026-03-20', '6:30 PM',  'The Mercury',          array['🎷 Live Jazz','🍷 Wine Pairing'], 3, 30,  'active'),
    (ev_pitch,trey,     'plus_one', 'Startup Pitch Night',  'Ten startups pitch investors.',     'Great for startup folks.', 'networking',                                       '2026-04-02', '6:00 PM',  'Atlanta Tech Village', array['🚀 Startup Energy','🤝 Networking'], 7, 150, 'active')
  on conflict (id) do nothing;

  -- Three completed invites where YOU were the +1.
  insert into invites (id, event_id, inviter_id, invitee_id, status)
  values
    (inv_gala, ev_gala, lawrence, me, 'reviewed'),
    (inv_chef, ev_chef, maya,     me, 'reviewed'),
    (inv_ai,   ev_ai,   devon,    me, 'reviewed')
  on conflict (id) do nothing;

  -- Reviews of you — drive endorsement counts via the trigger.
  insert into reviews (invite_id, reviewer_id, reviewee_id, sparks_awarded, gave_graces, gave_aura, gave_echoes, note)
  values
    (inv_gala, lawrence, me, 60, false, true,  false, 'Lit the room up.'),
    (inv_chef, maya,     me, 45, true,  false, false, 'Knew every fork.'),
    (inv_ai,   devon,    me, 80, true,  true,  true,  'Carried the whole night.')
  on conflict (invite_id) do nothing;

  -- Top up your sparks total to ~312 via additional ledger entries.
  -- Reviews above already award 60+45+80 = 185 sparks plus endorsement
  -- bonuses; we'll add a few attendance/community grants for variety.
  insert into sparks_ledger (profile_id, delta, reason, ref_id) values
    (me, 50, 'event_attended', inv_gala),
    (me, 50, 'event_attended', inv_chef),
    (me, 50, 'event_attended', inv_ai),
    (me, 25, 'event_hosted',   null),
    (me, 12, 'community_post', null);

  -- Bump endorsement counts to Amanda's 11/9/7 by adding additional
  -- direct review records to other (also seeded) past invites would
  -- be the real path; for the dev seed we just top up the counters.
  update profiles
    set graces_count = greatest(graces_count, 11),
        aura_count   = greatest(aura_count,   9),
        echoes_count = greatest(echoes_count, 7)
    where id = me;
end $$;
