import { NextRequest, NextResponse } from "next/server";
import { stripe, PLANS } from "@/lib/stripe";
import { supabaseAdmin, validateApiKey } from "@/lib/supabase";

// POST /api/stripe/checkout — create a Stripe Checkout session
export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization");
  let userId: string | null = null;
  let stripeCustomerId: string | null = null;
  let userEmail: string | null = null;

  if (auth?.startsWith("Bearer ")) {
    const apiKey = auth.slice(7).trim();
    const profile = await validateApiKey(apiKey);
    if (profile) {
      userId = profile.id;
      // Fetch stripe customer id and email
      const { data: profileFull } = await supabaseAdmin
        .from("profiles")
        .select("stripe_customer_id, id")
        .eq("id", profile.id)
        .single();
      stripeCustomerId = profileFull?.stripe_customer_id ?? null;

      // Get email from auth
      const { data: userData } = await supabaseAdmin.auth.admin.getUserById(profile.id);
      userEmail = userData?.user?.email ?? null;
    }
  }

  const body = await req.json().catch(() => ({}));
  const { plan } = body as { plan?: "pro" | "enterprise" };

  if (!plan || !PLANS[plan]) {
    return NextResponse.json(
      { error: "Invalid plan. Must be 'pro' or 'enterprise'." },
      { status: 400 }
    );
  }

  const planConfig = PLANS[plan];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://skillstore.intelliforge.tech";

  try {
    // Create or reuse Stripe customer
    if (!stripeCustomerId && userEmail) {
      const customer = await stripe.customers.create({
        email: userEmail,
        metadata: { userId: userId ?? "" },
      });
      stripeCustomerId = customer.id;

      if (userId) {
        await supabaseAdmin
          .from("profiles")
          .update({ stripe_customer_id: stripeCustomerId })
          .eq("id", userId);
      }
    }

    const sessionParams: Parameters<typeof stripe.checkout.sessions.create>[0] = {
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: planConfig.priceId,
          quantity: 1,
        },
      ],
      success_url: `${siteUrl}/dashboard?upgraded=true&plan=${plan}`,
      cancel_url: `${siteUrl}/pricing?cancelled=true`,
      metadata: {
        userId: userId ?? "",
        plan,
      },
      subscription_data: {
        metadata: {
          userId: userId ?? "",
          plan,
        },
      },
    };

    if (stripeCustomerId) {
      sessionParams.customer = stripeCustomerId;
    } else if (userEmail) {
      sessionParams.customer_email = userEmail;
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error:", err);
    const msg = err instanceof Error ? err.message : "Failed to create checkout session";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// GET /api/stripe/checkout — support query param redirect from landing page
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const plan = searchParams.get("plan") as "pro" | "enterprise" | null;

  if (!plan || !PLANS[plan]) {
    return NextResponse.redirect(
      new URL("/pricing", req.url)
    );
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://skillstore.intelliforge.tech";

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: PLANS[plan].priceId,
          quantity: 1,
        },
      ],
      success_url: `${siteUrl}/dashboard?upgraded=true&plan=${plan}`,
      cancel_url: `${siteUrl}/pricing?cancelled=true`,
      metadata: { plan },
    });

    return NextResponse.redirect(session.url!);
  } catch (err) {
    console.error("Stripe checkout GET error:", err);
    return NextResponse.redirect(new URL("/pricing?error=checkout_failed", req.url));
  }
}
