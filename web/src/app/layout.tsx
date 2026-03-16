import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "SkillStore — AI Skill Marketplace for Claude Code & Cursor",
  description:
    "Discover, install, and share AI skills (SKILL.md) for Claude Code and Cursor via MCP. The developer-first skill registry by IntelliForge AI.",
  keywords: ["MCP", "AI skills", "Claude Code", "Cursor", "SKILL.md", "IntelliForge"],
  authors: [{ name: "Girish B. Hiremath", url: "https://intelliforge.tech" }],
  openGraph: {
    title: "SkillStore — AI Skill Marketplace",
    description: "The MCP-powered skill registry for AI coding agents.",
    url: "https://skillstore.intelliforge.tech",
    siteName: "SkillStore",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SkillStore — AI Skill Marketplace",
    description: "Discover and install AI skills for Claude Code & Cursor via MCP.",
    creator: "@BuildwithAiGiri",
  },
};

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-cyan-900/40 bg-gray-950/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 shadow-lg shadow-cyan-500/25 group-hover:shadow-cyan-500/50 transition-all">
              <span className="text-sm font-bold text-white">S</span>
            </div>
            <span className="text-lg font-bold text-white">
              Skill<span className="text-gradient">Store</span>
            </span>
          </Link>

          {/* Nav links */}
          <div className="hidden md:flex items-center gap-8">
            <Link
              href="/skills"
              className="text-sm text-gray-400 hover:text-cyan-400 transition-colors"
            >
              Skills
            </Link>
            <Link
              href="/pricing"
              className="text-sm text-gray-400 hover:text-cyan-400 transition-colors"
            >
              Pricing
            </Link>
            <Link
              href="/dashboard"
              className="text-sm text-gray-400 hover:text-cyan-400 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/submit"
              className="text-sm text-gray-400 hover:text-cyan-400 transition-colors"
            >
              Submit
            </Link>
          </div>

          {/* Auth */}
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-2 text-sm text-gray-300 hover:border-cyan-700 hover:text-cyan-300 transition-all"
            >
              Sign In
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity shadow-lg shadow-cyan-500/25"
            >
              Get Pro
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="border-t border-gray-800 bg-gray-950 py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600">
                <span className="text-xs font-bold text-white">S</span>
              </div>
              <span className="font-bold text-white">SkillStore</span>
            </Link>
            <p className="text-xs text-gray-500 leading-relaxed">
              The MCP-powered AI skill registry for Claude Code and Cursor.
              BuildwithAiGiri MVP #4.
            </p>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Product
            </h4>
            <ul className="space-y-2">
              {["Skills", "Pricing", "Dashboard", "Submit"].map((item) => (
                <li key={item}>
                  <Link
                    href={`/${item.toLowerCase()}`}
                    className="text-sm text-gray-500 hover:text-cyan-400 transition-colors"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Developers
            </h4>
            <ul className="space-y-2">
              {["Docs", "MCP Guide", "API Reference", "GitHub"].map((item) => (
                <li key={item}>
                  <Link
                    href="#"
                    className="text-sm text-gray-500 hover:text-cyan-400 transition-colors"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Company
            </h4>
            <ul className="space-y-2">
              {[
                { label: "IntelliForge AI", href: "https://intelliforge.tech" },
                { label: "BuildwithAiGiri", href: "#" },
                { label: "Privacy", href: "/privacy" },
                { label: "Terms", href: "/terms" },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-sm text-gray-500 hover:text-cyan-400 transition-colors"
                    target={item.href.startsWith("http") ? "_blank" : undefined}
                    rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-600">
            © 2025 IntelliForge AI. Built by Girish B. Hiremath.
          </p>
          <p className="text-xs text-gray-600">
            BuildwithAiGiri MVP #4 —{" "}
            <a
              href="https://intelliforge.tech"
              className="text-cyan-600 hover:text-cyan-400 transition-colors"
              target="_blank"
              rel="noopener noreferrer"
            >
              intelliforge.tech
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-gray-950 text-gray-100 antialiased">
        <Navbar />
        <main className="pt-16">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
