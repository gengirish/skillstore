import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, validateApiKey, checkDailyLimit } from "@/lib/supabase";

// GET /api/skills/mine — return all skills owned by the authenticated user
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Authorization required. Set SKILLSTORE_API_KEY." },
      { status: 401 }
    );
  }

  const apiKey = auth.slice(7).trim();
  const profile = await validateApiKey(apiKey);

  if (!profile) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  if (!checkDailyLimit(profile)) {
    return NextResponse.json(
      {
        error:
          "Daily MCP call limit reached. Upgrade at https://skillstore.intelliforge.tech/pricing",
      },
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
    tool_name: "get_my_skills",
  });

  const { data, error } = await supabaseAdmin
    .from("skills")
    .select(
      "id, name, slug, description, category, tags, github_url, version, install_count, view_count, upvotes, is_public, created_at, updated_at"
    )
    .eq("owner_id", profile.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("skills/mine GET error:", error);
    return NextResponse.json({ error: "Failed to fetch your skills" }, { status: 500 });
  }

  const publicCount = (data ?? []).filter((s) => s.is_public).length;
  const privateCount = (data ?? []).filter((s) => !s.is_public).length;

  return NextResponse.json({
    skills: data ?? [],
    count: (data ?? []).length,
    public_count: publicCount,
    private_count: privateCount,
    tier: profile.tier,
  });
}
