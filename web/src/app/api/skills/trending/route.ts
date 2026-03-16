import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, validateApiKey, checkDailyLimit } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const period = searchParams.get("period") || "week";

  // Optional auth for rate limiting
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) {
    const apiKey = auth.slice(7).trim();
    const profile = await validateApiKey(apiKey);
    if (!profile) {
      return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
    }
    if (!checkDailyLimit(profile)) {
      return NextResponse.json(
        { error: "Daily MCP call limit reached. Upgrade at https://skillstore.intelliforge.tech/pricing" },
        { status: 429 }
      );
    }
    // Increment daily call count
    await supabaseAdmin
      .from("profiles")
      .update({ daily_calls_count: profile.daily_calls_count + 1 })
      .eq("id", profile.id);

    await supabaseAdmin.from("api_usage").insert({
      user_id: profile.id,
      tool_name: "get_trending",
    });
  }

  // Calculate time window
  const now = new Date();
  const periodMap: Record<string, number> = {
    day: 1,
    week: 7,
    month: 30,
  };
  const days = periodMap[period] ?? 7;
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

  // Get top skills ordered by install_count + upvotes for the period
  // We use a composite score: install_count * 1 + upvotes * 3 (upvotes weighted higher)
  const { data, error } = await supabaseAdmin
    .from("skills")
    .select(
      "id, name, slug, description, category, tags, github_url, version, install_count, view_count, upvotes, is_public, created_at"
    )
    .eq("is_public", true)
    .gte("updated_at", since)
    .order("install_count", { ascending: false })
    .limit(10);

  if (error) {
    console.error("trending GET error:", error);
    return NextResponse.json({ error: "Failed to fetch trending skills" }, { status: 500 });
  }

  // Sort by composite score client-side
  const scored = (data ?? []).sort(
    (a, b) => b.install_count * 1 + b.upvotes * 3 - (a.install_count * 1 + a.upvotes * 3)
  );

  return NextResponse.json({ skills: scored, period, count: scored.length });
}
