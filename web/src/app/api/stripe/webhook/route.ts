import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase";
import Stripe from "stripe";

// Stripe requires raw body for webhook signature verification
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !webhookSecret) {
    console.error("Missing stripe-signature or STRIPE_WEBHOOK_SECRET");
    return NextResponse.json({ error: "Missing webhook configuration" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Webhook signature verification failed";
    console.error("Webhook signature error:", msg);
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  console.log(`Stripe webhook received: ${event.type}`);

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const plan = session.metadata?.plan as "pro" | "enterprise" | undefined;
        const subscriptionId = session.subscription as string | null;
        const customerId = session.customer as string | null;

        if (!userId || !plan) {
          console.warn("checkout.session.completed: missing userId or plan in metadata");
          break;
        }

        const tierMap: Record<string, "pro" | "enterprise"> = {
          pro: "pro",
          enterprise: "enterprise",
        };

        const tier = tierMap[plan];
        if (!tier) {
          console.warn("checkout.session.completed: unknown plan:", plan);
          break;
        }

        const updates: Record<string, unknown> = { tier };
        if (subscriptionId) updates.stripe_subscription_id = subscriptionId;
        if (customerId) updates.stripe_customer_id = customerId;

        const { error } = await supabaseAdmin
          .from("profiles")
          .update(updates)
          .eq("id", userId);

        if (error) {
          console.error("Failed to update profile tier:", error);
        } else {
          console.log(`User ${userId} upgraded to ${tier}`);
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (!userId) {
          // Try to find by stripe_subscription_id
          const { data: profileRow } = await supabaseAdmin
            .from("profiles")
            .select("id")
            .eq("stripe_subscription_id", subscription.id)
            .single();

          if (profileRow) {
            const status = subscription.status;
            if (status === "active" || status === "trialing") {
              const plan = subscription.metadata?.plan as string;
              const tierMap: Record<string, "pro" | "enterprise"> = {
                pro: "pro",
                enterprise: "enterprise",
              };
              const tier = tierMap[plan];
              if (tier) {
                await supabaseAdmin
                  .from("profiles")
                  .update({ tier })
                  .eq("id", profileRow.id);
                console.log(`User ${profileRow.id} subscription updated to ${tier}`);
              }
            }
          }
          break;
        }

        const plan = subscription.metadata?.plan as string;
        const tierMap: Record<string, "pro" | "enterprise"> = {
          pro: "pro",
          enterprise: "enterprise",
        };
        const tier = tierMap[plan];
        if (tier && (subscription.status === "active" || subscription.status === "trialing")) {
          await supabaseAdmin.from("profiles").update({ tier }).eq("id", userId);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.userId;

        if (userId) {
          const { error } = await supabaseAdmin
            .from("profiles")
            .update({
              tier: "free",
              stripe_subscription_id: null,
            })
            .eq("id", userId);

          if (error) {
            console.error("Failed to downgrade profile tier:", error);
          } else {
            console.log(`User ${userId} downgraded to free`);
          }
        } else {
          // Fallback: find by subscription id
          const { data: profileRow } = await supabaseAdmin
            .from("profiles")
            .select("id")
            .eq("stripe_subscription_id", subscription.id)
            .single();

          if (profileRow) {
            await supabaseAdmin
              .from("profiles")
              .update({ tier: "free", stripe_subscription_id: null })
              .eq("id", profileRow.id);
            console.log(`User ${profileRow.id} downgraded to free (by subscription id lookup)`);
          }
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        // Log payment failures — in production, send an email reminder
        console.warn(`Payment failed for customer: ${invoice.customer}`);
        break;
      }

      default:
        console.log(`Unhandled Stripe event: ${event.type}`);
    }
  } catch (err) {
    console.error("Webhook handler error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
