import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { stripe } from "@/lib/stripe";
import { PRICING, BOOST_DURATION_HOURS } from "@/lib/constants";

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json() as { kind: "boost" | "event_post"; event_id?: string };
  const { kind, event_id } = body;

  if (kind !== "boost" && kind !== "event_post") {
    return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
  }
  if (kind === "event_post" && !event_id) {
    return NextResponse.json({ error: "event_id required for event_post" }, { status: 400 });
  }

  const origin = req.headers.get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const isBoost = kind === "boost";
  const amountCents = isBoost ? PRICING.boost_3_day_cents : PRICING.event_post_cents;
  const productName = isBoost
    ? `PlusOne Profile Boost (${BOOST_DURATION_HOURS}h)`
    : "PlusOne Host Event Post";
  const productDescription = isBoost
    ? "Your profile rises to the top of the feed and your Sparks jar glows brighter for 3 days."
    : "List your event on PlusOne and attract the perfect +1 companion.";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: amountCents,
          product_data: {
            name: productName,
            description: productDescription,
          },
        },
      },
    ],
    metadata: {
      kind,
      profile_id: user.id,
      ...(event_id ? { event_id } : {}),
    },
    success_url: isBoost
      ? `${origin}/profile?boost=success`
      : `${origin}/event/${event_id}?posted=paid`,
    cancel_url: isBoost
      ? `${origin}/profile`
      : `${origin}/post`,
  });

  return NextResponse.json({ url: session.url });
}
