-- ============================================
-- +1 Seed Data
-- ============================================
-- INSTRUCTIONS:
-- 1. Sign up in the app first (email or Google)
-- 2. Go to Supabase Dashboard → Authentication → Users
-- 3. Copy your user UUID
-- 4. Replace YOUR_USER_ID_HERE below with your UUID
-- 5. Run this SQL in Supabase SQL Editor
-- ============================================

-- Replace this with your actual user ID from Supabase Auth
DO $$
DECLARE
  seed_user_id uuid := 'YOUR_USER_ID_HERE';
BEGIN

-- Update profile with seed data
UPDATE profiles SET
  full_name = 'Lawrence N.',
  avatar_initials = 'LN',
  trust_score = 5.0,
  events_shared = 32,
  events_claimed = 18,
  membership_tier = 'pro',
  monthly_invites_remaining = 8,
  city = 'Atlanta'
WHERE id = seed_user_id;

-- Insert seed events
INSERT INTO events (host_id, title, description, plus_one_note, category, event_date, event_time, location_name, location_address, dress_code, vibes, gradient_index, attendees_estimate, spots_available, status, is_seed_data) VALUES
(seed_user_id, 'Atlanta Tech Gala 2026', 'Annual celebration of Atlanta''s tech innovators. Open bar, live jazz, and incredible networking with founders and VCs.', 'I have a +1 but my partner is traveling. Looking for someone in tech who''d appreciate the connections!', 'gala', '2026-03-22', '7:00 PM', 'The Gathering Spot, Atlanta', '384 Northyards Blvd NW, Atlanta, GA', 'Black Tie Optional', ARRAY['🥂 Open Bar', '🎷 Live Music', '💼 Investor Access', '📸 Photo Ops'], 1, 247, 1, 'active', true),

(seed_user_id, 'Private Chef''s Table at Bacchanalia', 'Exclusive 12-person chef''s table dinner with wine pairings. Five-course tasting menu featuring seasonal ingredients.', 'My friend canceled last minute — this is a $350/plate dinner and I''d hate to waste it. Foodies preferred!', 'dinner', '2026-03-15', '8:30 PM', 'Bacchanalia, Atlanta', '1460 Ellsworth Industrial Blvd NW, Atlanta, GA', 'Smart Casual', ARRAY['🍷 Wine Pairing', '👨‍🍳 Private Chef', '🌿 Farm-to-Table', '💎 Exclusive'], 0, 12, 1, 'active', true),

(seed_user_id, 'Women in AI Summit — VIP After Party', 'Intimate rooftop gathering following the Women in AI Summit. Connect with speakers, panelists, and industry leaders.', 'I''m a speaker at the summit and get a VIP +1 for the after party. Amazing opportunity to network!', 'networking', '2026-03-28', '9:00 PM', 'Ponce City Market Rooftop', '675 Ponce De Leon Ave NE, Atlanta, GA', 'Cocktail', ARRAY['🌃 Rooftop Views', '🤖 AI Leaders', '👩‍💻 Women in Tech', '🍸 Cocktails'], 2, 85, 1, 'active', true),

(seed_user_id, 'SZA — SOS Tour', 'Floor seats, section 3. Incredible show — seen her twice already and it''s worth every second.', 'My bestie got COVID 😭 I refuse to let this floor seat go empty. Who''s coming with me?!', 'concert', '2026-04-05', '7:30 PM', 'State Farm Arena, Atlanta', '1 State Farm Dr, Atlanta, GA', 'Come as you are', ARRAY['🎤 Floor Seats', '💃 Dancing', '📱 Content Worthy', '🔥 Sold Out'], 6, 18000, 1, 'active', true),

(seed_user_id, 'Hawks vs. Celtics — Courtside', 'Courtside seats from my company''s season tickets. These are INSANE seats — you can hear the sneakers squeak.', 'Company gives me 2 courtside seats but none of my coworkers are into basketball. Any Hawks fans?', 'sports', '2026-03-19', '7:00 PM', 'State Farm Arena, Atlanta', '1 State Farm Dr, Atlanta, GA', 'Casual / Rep your team', ARRAY['🏀 Courtside', '🍻 Drinks Included', '📺 Big Screen', '⭐ Premium'], 4, 16000, 1, 'active', true),

(seed_user_id, 'D''on Speaks — AI for Entrepreneurs', 'Full-day conference on leveraging AI for business growth. Workshops, panels, and hands-on demos with top tools.', 'I always get a +1 for D''on''s events. If you''re a business owner curious about AI, this will change your game.', 'conference', '2026-04-12', '10:00 AM', 'Georgia World Congress Center', '285 Andrew Young International Blvd NW, Atlanta, GA', 'Business Casual', ARRAY['🧠 AI Workshops', '🚀 Startup Energy', '🤝 Networking', '📚 Hands-on'], 5, 500, 1, 'active', true),

(seed_user_id, 'Rooftop Jazz & Wine Night', 'Curated evening of live jazz, natural wines, and good conversation. Small group, big vibes.', 'My partner can''t make it and I don''t want to go alone — this is the perfect chill night out.', 'dinner', '2026-03-20', '6:30 PM', 'The Mercury, Atlanta', '659 Auburn Ave NE, Atlanta, GA', 'Smart Casual', ARRAY['🎷 Live Jazz', '🍷 Wine Pairing', '🌃 Rooftop', '✨ Intimate'], 3, 30, 1, 'active', true),

(seed_user_id, 'Startup Pitch Night — Atlanta Edition', 'Watch 10 startups pitch to a panel of investors. Mingle with founders after. Cash bar and appetizers.', 'I volunteer at these events and always get a guest pass. Great for anyone in the startup scene!', 'networking', '2026-04-02', '6:00 PM', 'Atlanta Tech Village', '3423 Piedmont Rd NE, Atlanta, GA', 'Business Casual', ARRAY['🚀 Startup Energy', '🤝 Networking', '🍸 Cocktails', '💡 Innovation'], 7, 150, 1, 'active', true);

END $$;
