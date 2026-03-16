import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, validateApiKey, checkDailyLimit } from "@/lib/supabase";

function extractApiKey(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();
  return null;
}

// GET /api/skills — search and list public skills
export async function GET(req: NextRequest) {
  const apiKey = extractApiKey(req);
  let profile: Awaited<ReturnType<typeof validateApiKey>> = null;

  if (apiKey) {
    profile = await validateApiKey(apiKey);
    if (!profile) {
      return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
    }
    if (!checkDailyLimit(profile)) {
      return NextResponse.json(
        {
          error: `Daily MCP call limit reached (50/day on Free plan). Upgrade at https://skillstore.intelliforge.tech/pricing`,
        },
        { status: 429 }
      );
    }
    // Increment daily call count
    await supabaseAdmin
      .from("profiles")
      .update({ daily_calls_count: profile.daily_calls_count + 1 })
      .eq("id", profile.id);

    // Log usage
    await supabaseAdmin.from("api_usage").insert({
      user_id: profile.id,
      tool_name: "search_skills",
    });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category");
  const tags = searchParams.get("tags");
  const limit = Math.min(parseInt(searchParams.get("limit") || "10", 10), 50);
  const offset = parseInt(searchParams.get("offset") || "0", 10);

  let query = supabaseAdmin
    .from("skills")
    .select(
      "id, name, slug, description, category, tags, github_url, version, install_count, view_count, upvotes, is_public, created_at, owner_id"
    )
    .eq("is_public", true)
    .order("install_count", { ascending: false })
    .range(offset, offset + limit - 1);

  if (q) {
    query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
  }
  if (category) {
    query = query.eq("category", category);
  }
  if (tags) {
    const tagArray = tags.split(",").map((t) => t.trim()).filter(Boolean);
    if (tagArray.length > 0) {
      query = query.overlaps("tags", tagArray);
    }
  }

  const { data, error } = await query;

  if (error) {
    console.error("skills GET error:", error);
    return NextResponse.json({ error: "Failed to fetch skills" }, { status: 500 });
  }

  return NextResponse.json({ skills: data, count: data?.length ?? 0 });
}

// POST /api/skills — create a new skill (auth required)
export async function POST(req: NextRequest) {
  const apiKey = extractApiKey(req);
  if (!apiKey) {
    return NextResponse.json({ error: "Authorization required" }, { status: 401 });
  }

  const profile = await validateApiKey(apiKey);
  if (!profile) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  if (!checkDailyLimit(profile)) {
    return NextResponse.json(
      {
        error: "Daily MCP call limit reached. Upgrade at https://skillstore.intelliforge.tech/pricing",
      },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { name, description, category, skill_md, github_url, tags, is_public } = body;

  if (!name || !description || !category || !skill_md) {
    return NextResponse.json(
      { error: "Missing required fields: name, description, category, skill_md" },
      { status: 400 }
    );
  }

  // Tier limit checks
  if (is_public === false && profile.tier === "free") {
    return NextResponse.json(
      { error: "Private skills require Pro or Enterprise plan. Upgrade at https://skillstore.intelliforge.tech/pricing" },
      { status: 403 }
    );
  }

  if (profile.tier === "free" && profile.skills_submitted_count >= 1) {
    return NextResponse.json(
      {
        error:
          "Free plan allows only 1 public skill submission. Upgrade to Pro for unlimited submissions.",
      },
      { status: 403 }
    );
  }

  if (profile.tier === "pro" && is_public === false) {
    // Check private skill limit (25)
    const { count } = await supabaseAdmin
      .from("skills")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", profile.id)
      .eq("is_public", false);

    if ((count ?? 0) >= 25) {
      return NextResponse.json(
        {
          error:
            "Pro plan allows up to 25 private skills. Upgrade to Enterprise for unlimited private skills.",
        },
        { status: 403 }
      );
    }
  }

  // Generate slug
  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now()}`;

  const { data, error } = await supabaseAdmin
    .from("skills")
    .insert({
      owner_id: profile.id,
      name: name.trim(),
      slug,
      description: description.trim(),
      category: category.trim().toLowerCase(),
      skill_md,
      github_url: github_url || null,
      tags: Array.isArray(tags) ? tags : [],
      is_public: is_public !== false,
      version: "1.0.0",
    })
    .select()
    .single();

  if (error) {
    console.error("skills POST error:", error);
    return NextResponse.json({ error: "Failed to create skill" }, { status: 500 });
  }

  // Increment skills submitted count and daily call count
  await supabaseAdmin
    .from("profiles")
    .update({
      skills_submitted_count: profile.skills_submitted_count + 1,
      daily_calls_count: profile.daily_calls_count + 1,
    })
    .eq("id", profile.id);

  // Save first version
  await supabaseAdmin.from("skill_versions").insert({
    skill_id: data.id,
    version: "1.0.0",
    skill_md,
    changelog: "Initial release",
  });

  await supabaseAdmin.from("api_usage").insert({
    user_id: profile.id,
    tool_name: "submit_skill",
  });

  return NextResponse.json(data, { status: 201 });
}
