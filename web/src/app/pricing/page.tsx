import Link from "next/link";

const TIERS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Get started with AI skill discovery at no cost.",
    highlighted: false,
    badge: null,
    cta: "Get Started Free",
    ctaHref: "/dashboard",
    features: {
      "MCP tool calls": "50 / day",
      "Private skills": "0",
      "Submit skills": "1 public",
      "Analytics": false,
      "Version history": false,
      "Team members": "1",
      "Support": "Community",
      "Custom endpoint": false,
    },
  },
  {
    name: "Pro",
    price: "$12",
    period: "/ month",
    description: "Unlimited power for serious AI developers.",
    highlighted: true,
    badge: "Most Popular",
    cta: "Start Pro — $12/mo",
    ctaHref: "/api/stripe/checkout?plan=pro",
    features: {
      "MCP tool calls": "Unlimited",
      "Private skills": "25",
      "Submit skills": "Unlimited public",
      "Analytics": true,
      "Version history": true,
      "Team members": "1",
      "Support": "Email",
      "Custom endpoint": false,
    },
  },
  {
    name: "Enterprise",
    price: "$49",
    period: "/ month",
    description: "Built for teams shipping AI-first products.",
    highlighted: false,
    badge: null,
    cta: "Start Enterprise — $49/mo",
    ctaHref: "/api/stripe/checkout?plan=enterprise",
    features: {
      "MCP tool calls": "Unlimited",
      "Private skills": "Unlimited",
      "Submit skills": "Unlimited + team",
      "Analytics": "Advanced",
      "Version history": true,
      "Team members": "20",
      "Support": "Priority + SLA",
      "Custom endpoint": true,
    },
  },
];

const COMPARISON_ROWS = [
  "MCP tool calls",
  "Private skills",
  "Submit skills",
  "Analytics",
  "Version history",
  "Team members",
  "Support",
  "Custom endpoint",
];

const FAQ = [
  {
    q: "What is an MCP tool call?",
    a: "Every time your AI assistant (Claude Code, Cursor) calls a SkillStore tool—like searching for skills or getting skill details—that counts as one tool call. Free plan includes 50 per day, which resets at midnight UTC.",
  },
  {
    q: "Can I switch plans anytime?",
    a: "Yes. Upgrade or downgrade at any time. When you upgrade, you get access immediately. When you downgrade, changes take effect at the end of the billing period.",
  },
  {
    q: "What happens to my private skills if I downgrade?",
    a: "Your private skills are preserved but hidden from the MCP API until you re-upgrade. You can export them anytime from the Dashboard.",
  },
  {
    q: "Do you offer a free trial for Pro?",
    a: "We offer a 14-day money-back guarantee on all paid plans. No questions asked.",
  },
  {
    q: "What is a custom MCP endpoint?",
    a: "Enterprise customers get a dedicated MCP endpoint (e.g., mcp.yourcompany.intelliforge.tech) for isolation, higher rate limits, and on-premise-style control.",
  },
  {
    q: "Is SkillStore open source?",
    a: "The MCP client (skillstore-mcp npm package) is open source on GitHub. The web platform and API are proprietary.",
  },
];

function FeatureValue({ value }: { value: string | boolean | null }) {
  if (value === true) return <span className="text-cyan-400 text-lg">✓</span>;
  if (value === false) return <span className="text-gray-600 text-lg">—</span>;
  return <span className="text-sm text-gray-300">{value}</span>;
}

export default function PricingPage() {
  return (
    <div className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-16 text-center">
          <h1 className="mb-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Simple, transparent{" "}
            <span className="text-gradient">pricing</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-gray-400">
            Start free. No credit card required. Upgrade when your workflow demands more.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="mb-20 grid gap-6 md:grid-cols-3">
          {TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`relative rounded-2xl border p-8 flex flex-col ${
                tier.highlighted
                  ? "border-cyan-500/50 bg-gradient-to-b from-cyan-950/30 to-gray-900 shadow-2xl shadow-cyan-500/10"
                  : "border-gray-800 bg-gray-900/50"
              }`}
            >
              {tier.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-1 text-xs font-bold text-white tracking-wide">
                    {tier.badge}
                  </span>
                </div>
              )}

              <div className="mb-6">
                <h2 className="mb-1 text-xl font-bold text-white">{tier.name}</h2>
                <p className="mb-4 text-sm text-gray-500">{tier.description}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-extrabold text-white">{tier.price}</span>
                  <span className="text-gray-500">{tier.period}</span>
                </div>
              </div>

              <ul className="mb-8 flex-1 space-y-3">
                {Object.entries(tier.features).map(([feat, val]) => (
                  <li key={feat} className="flex items-start justify-between gap-4 text-sm">
                    <span className="text-gray-400">{feat}</span>
                    <span className="shrink-0 font-medium">
                      <FeatureValue value={val} />
                    </span>
                  </li>
                ))}
              </ul>

              <a
                href={tier.ctaHref}
                className={`block rounded-xl px-6 py-3.5 text-center text-sm font-semibold transition-all ${
                  tier.highlighted
                    ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-white hover:opacity-90 shadow-lg shadow-cyan-500/25"
                    : "border border-gray-700 bg-gray-800/50 text-gray-300 hover:border-cyan-700 hover:text-cyan-300"
                }`}
              >
                {tier.cta}
              </a>
            </div>
          ))}
        </div>

        {/* Comparison Table */}
        <div className="mb-20">
          <h2 className="mb-8 text-2xl font-bold text-center">Full Feature Comparison</h2>
          <div className="overflow-x-auto rounded-2xl border border-gray-800">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 bg-gray-900/70">
                  <th className="p-4 text-left text-gray-400 font-medium w-1/3">Feature</th>
                  {TIERS.map((tier) => (
                    <th
                      key={tier.name}
                      className={`p-4 text-center font-bold ${
                        tier.highlighted ? "text-cyan-400" : "text-white"
                      }`}
                    >
                      {tier.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row, i) => (
                  <tr
                    key={row}
                    className={`border-b border-gray-800/50 ${
                      i % 2 === 0 ? "bg-gray-900/20" : ""
                    }`}
                  >
                    <td className="p-4 text-gray-300 font-medium">{row}</td>
                    {TIERS.map((tier) => (
                      <td key={tier.name} className="p-4 text-center">
                        <FeatureValue value={tier.features[row as keyof typeof tier.features]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div className="mb-16">
          <h2 className="mb-10 text-2xl font-bold text-center">
            Frequently Asked Questions
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {FAQ.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-gray-800 bg-gray-900/50 p-6"
              >
                <h3 className="mb-2 font-semibold text-white">{item.q}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="rounded-2xl border border-cyan-900/40 bg-gradient-to-r from-cyan-950/30 to-violet-950/30 p-12 text-center">
          <h2 className="mb-3 text-2xl font-bold">Ready to supercharge your AI workflow?</h2>
          <p className="mb-8 text-gray-400">
            Join 8,400+ developers already using SkillStore to ship faster with AI.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/dashboard"
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-8 py-3.5 font-semibold text-white hover:opacity-90 transition-opacity shadow-lg shadow-cyan-500/25"
            >
              Start for Free
            </Link>
            <Link
              href="/skills"
              className="rounded-xl border border-gray-700 bg-gray-800/50 px-8 py-3.5 font-semibold text-gray-300 hover:border-cyan-700 hover:text-cyan-300 transition-all"
            >
              Browse Skills
            </Link>
          </div>
          <p className="mt-6 text-xs text-gray-600">
            14-day money-back guarantee · No credit card for free plan · Cancel anytime
          </p>
        </div>
      </div>
    </div>
  );
}
