import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";
import { BOOST_DURATION_HOURS } from "@/lib/constants";
import type Stripe from "stripe";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig!, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const { kind, profile_id, event_id } = session.metadata ?? {};

  if (!kind || !profile_id) {
    return NextResponse.json({ error: "Missing metadata" }, { status: 400 });
  }

  const supabase = await createClient();

  const nowIso = new Date().toISOString();
  const amountCents = session.amount_total ?? 0;

  if (kind === "boost") {
    const endsAt = new Date(Date.now() + BOOST_DURATION_HOURS * 60 * 60 * 1000).toISOString();

    const { data: boost, error: boostErr } = await supabase
      .from("boosts")
      .insert({ profile_id, ends_at: endsAt })
      .select("id")
      .single();

    if (boostErr) {
      console.error("boost insert failed", boostErr);
      return NextResponse.json({ error: boostErr.message }, { status: 500 });
    }

    await supabase
      .from("profiles")
      .update({ boost_until: endsAt })
      .eq("id", profile_id);

    await supabase.from("sparks_ledger").insert({
      profile_id,
      delta: 0,
      reason: "boost_purchase",
      ref_id: boost.id,
    });

    await supabase
      .from("payments")
      .insert({
        profile_id,
        kind: "boost",
        amount_cents: amountCents,
        currency: "usd",
        provider: "stripe",
        provider_ref: session.payment_intent as string,
        status: "succeeded",
        ref_boost_id: boost.id,
      });
  } else if (kind === "event_post" && event_id) {
    await supabase
      .from("events")
      .update({ is_paid: true, status: "active" })
      .eq("id", event_id);

    const { data: payment } = await supabase
      .from("payments")
      .insert({
        profile_id,
        kind: "event_post",
        amount_cents: amountCents,
        currency: "usd",
        provider: "stripe",
        provider_ref: session.payment_intent as string,
        status: "succeeded",
        ref_event_id: event_id,
      })
      .select("id")
      .single();

    if (payment) {
      await supabase
        .from("events")
        .update({ payment_id: payment.id })
        .eq("id", event_id);
    }
  }

  return NextResponse.json({ received: true });
}
