import Link from "next/link";

const STATS = [
  { value: "1,200+", label: "Skills" },
  { value: "8,400+", label: "Developers" },
  { value: "340K+", label: "Installs" },
];

const FEATURES = [
  {
    icon: "🔍",
    title: "Search via MCP",
    description:
      "Add SkillStore to Claude Code or Cursor in one line. Search 1,200+ skills directly from your AI assistant without leaving your editor.",
  },
  {
    icon: "🔒",
    title: "Private Vault",
    description:
      "Store your team's proprietary AI skills privately. Share them securely across your organization with Pro and Enterprise plans.",
  },
  {
    icon: "🏢",
    title: "Team Registry",
    description:
      "Enterprise teams get a private registry with up to 20 members, custom endpoints, advanced analytics, and priority SLA support.",
  },
];

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Perfect for individual exploration",
    features: [
      "50 MCP tool calls / day",
      "0 private skills",
      "1 public skill submission",
      "Community support",
    ],
    cta: "Get Started",
    ctaHref: "/dashboard",
    highlighted: false,
    badge: null,
  },
  {
    name: "Pro",
    price: "$12",
    period: "/ month",
    description: "For power users and indie developers",
    features: [
      "Unlimited MCP tool calls",
      "25 private skills",
      "Unlimited public submissions",
      "Skill analytics",
      "Version history",
      "Email support",
    ],
    cta: "Start Pro",
    ctaHref: "/api/stripe/checkout?plan=pro",
    highlighted: true,
    badge: "Most Popular",
  },
  {
    name: "Enterprise",
    price: "$49",
    period: "/ month",
    description: "For teams shipping AI-powered products",
    features: [
      "Everything in Pro",
      "Unlimited private skills",
      "20 team members",
      "Advanced analytics",
      "Custom MCP endpoint",
      "Priority support + SLA",
    ],
    cta: "Start Enterprise",
    ctaHref: "/api/stripe/checkout?plan=enterprise",
    highlighted: false,
    badge: null,
  },
];

const CLAUDE_CODE_SNIPPET = `{
  "mcpServers": {
    "skillstore": {
      "command": "npx",
      "args": ["-y", "skillstore-mcp"],
      "env": {
        "SKILLSTORE_API_KEY": "YOUR_API_KEY"
      }
    }
  }
}`;

const CURSOR_SNIPPET = `# .cursor/mcp.json
{
  "skillstore": {
    "command": "npx",
    "args": ["-y", "skillstore-mcp"],
    "env": {
      "SKILLSTORE_API_KEY": "YOUR_API_KEY"
    }
  }
}`;

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 pb-20 pt-24 sm:px-6 lg:px-8">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[600px] w-[600px] rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="absolute top-20 right-1/4 h-[300px] w-[300px] rounded-full bg-violet-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-800/50 bg-cyan-950/30 px-4 py-1.5 text-xs text-cyan-400">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
            BuildwithAiGiri MVP #4 — Now Live
          </div>

          <h1 className="mb-6 text-5xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
            The Skill Marketplace
            <br />
            <span className="text-gradient">for AI Coding Agents</span>
          </h1>

          <p className="mx-auto mb-10 max-w-2xl text-lg text-gray-400 sm:text-xl">
            Discover, install, and share{" "}
            <strong className="text-cyan-400">AI skills (SKILL.md files)</strong> for Claude
            Code and Cursor. One MCP config line. Instant access to{" "}
            <strong className="text-violet-400">1,200+ skills</strong>.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              href="/skills"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-8 py-3.5 text-base font-semibold text-white shadow-xl shadow-cyan-500/25 hover:opacity-90 transition-opacity"
            >
              Browse Skills
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-700 bg-gray-800/50 px-8 py-3.5 text-base font-semibold text-gray-300 hover:border-cyan-700 hover:text-cyan-300 transition-all"
            >
              View Pricing
            </Link>
          </div>

          {/* Install Snippet */}
          <div className="mx-auto max-w-2xl">
            <p className="mb-3 text-sm text-gray-500 uppercase tracking-wider font-medium">
              Add to Claude Code in 1 line
            </p>
            <div className="glass rounded-xl border border-cyan-900/40 p-4 text-left">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-500 font-mono">~/.claude/claude_desktop_config.json</span>
                <button className="text-xs text-cyan-500 hover:text-cyan-300 transition-colors">
                  Copy
                </button>
              </div>
              <pre className="overflow-x-auto text-xs text-cyan-300 font-mono leading-relaxed">
                {CLAUDE_CODE_SNIPPET}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y border-gray-800 bg-gray-900/50 py-8">
        <div className="mx-auto max-w-4xl px-4">
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-16">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-extrabold text-gradient">{stat.value}</div>
                <div className="mt-1 text-sm text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
              Everything you need for{" "}
              <span className="text-gradient">AI skill management</span>
            </h2>
            <p className="mx-auto max-w-2xl text-gray-400">
              SkillStore integrates with your AI coding workflow via the Model Context Protocol
              (MCP), making skill discovery instant and effortless.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="glass rounded-2xl border border-gray-800 p-8 hover:border-cyan-900/60 transition-all group"
              >
                <div className="mb-4 text-4xl">{feature.icon}</div>
                <h3 className="mb-3 text-xl font-semibold text-white group-hover:text-cyan-400 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-gray-400 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cursor Integration */}
      <section className="bg-gray-900/30 px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-4 text-2xl font-bold">Also works with Cursor</h2>
          <p className="mb-8 text-gray-400">Drop the same config into Cursor and you&apos;re set.</p>
          <div className="glass rounded-xl border border-violet-900/40 p-4 text-left mx-auto max-w-2xl">
            <pre className="overflow-x-auto text-xs text-violet-300 font-mono leading-relaxed">
              {CURSOR_SNIPPET}
            </pre>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="px-4 py-24 sm:px-6 lg:px-8" id="pricing">
        <div className="mx-auto max-w-6xl">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
              Simple, transparent{" "}
              <span className="text-gradient">pricing</span>
            </h2>
            <p className="text-gray-400">
              Start free. Upgrade when you need more skills, more power.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-2xl border p-8 flex flex-col ${
                  plan.highlighted
                    ? "border-cyan-500/50 bg-gradient-to-b from-cyan-950/30 to-gray-900 shadow-xl shadow-cyan-500/10"
                    : "border-gray-800 bg-gray-900/50"
                }`}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="rounded-full bg-gradient-to-r from-cyan-500 to-violet-600 px-3 py-1 text-xs font-semibold text-white">
                      {plan.badge}
                    </span>
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="mb-1 text-xl font-bold">{plan.name}</h3>
                  <p className="text-sm text-gray-500 mb-4">{plan.description}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-white">{plan.price}</span>
                    <span className="text-gray-500">{plan.period}</span>
                  </div>
                </div>
                <ul className="mb-8 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-gray-300">
                      <span className="mt-0.5 text-cyan-400 shrink-0">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <a
                  href={plan.ctaHref}
                  className={`block rounded-xl px-6 py-3 text-center text-sm font-semibold transition-all ${
                    plan.highlighted
                      ? "bg-gradient-to-r from-cyan-500 to-violet-600 text-white hover:opacity-90 shadow-lg shadow-cyan-500/25"
                      : "border border-gray-700 bg-gray-800/50 text-gray-300 hover:border-cyan-700 hover:text-cyan-300"
                  }`}
                >
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>

          <p className="mt-8 text-center text-sm text-gray-600">
            All plans include a 14-day money-back guarantee. No questions asked.
          </p>
        </div>
      </section>
    </div>
  );
}
