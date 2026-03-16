import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-06-20",
});

export const PLANS = {
  pro: {
    name: "Pro",
    price: 1200, // cents ($12.00/mo)
    priceId: process.env.STRIPE_PRO_PRICE_ID!,
    features: [
      "Unlimited MCP calls",
      "25 private skills",
      "Unlimited public skill submissions",
      "Skill analytics",
      "Version history",
      "Email support",
    ],
    limits: {
      daily_calls: Infinity,
      private_skills: 25,
      team_members: 1,
    },
  },
  enterprise: {
    name: "Enterprise",
    price: 4900, // cents ($49.00/mo)
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID!,
    features: [
      "Everything in Pro",
      "Unlimited private skills",
      "20 team members",
      "Advanced analytics",
      "Custom MCP endpoint",
      "Priority support + SLA",
    ],
    limits: {
      daily_calls: Infinity,
      private_skills: Infinity,
      team_members: 20,
    },
  },
} as const;

export type PlanKey = keyof typeof PLANS;

export function getPlanByPriceId(priceId: string): PlanKey | null {
  for (const [key, plan] of Object.entries(PLANS)) {
    if (plan.priceId === priceId) return key as PlanKey;
  }
  return null;
}

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(0)}`;
}
