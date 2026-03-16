import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, validateApiKey } from "@/lib/supabase";

function extractApiKey(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();
  return null;
}

// GET /api/skills/[id] — get a single skill by ID
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  // Check auth (optional — private skills need auth)
  const apiKey = extractApiKey(req);
  let userId: string | null = null;

  if (apiKey) {
    const profile = await validateApiKey(apiKey);
    if (profile) userId = profile.id;
  }

  const { data, error } = await supabaseAdmin
    .from("skills")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  // Private skill: only owner can view
  if (!data.is_public && data.owner_id !== userId) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  // Increment view count (fire-and-forget)
  supabaseAdmin
    .from("skills")
    .update({ view_count: (data.view_count ?? 0) + 1 })
    .eq("id", id)
    .then(() => {});

  return NextResponse.json(data);
}

// PATCH /api/skills/[id] — update a skill (owner only)
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const apiKey = extractApiKey(req);

  if (!apiKey) {
    return NextResponse.json({ error: "Authorization required" }, { status: 401 });
  }

  const profile = await validateApiKey(apiKey);
  if (!profile) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  // Verify ownership
  const { data: existing, error: fetchErr } = await supabaseAdmin
    .from("skills")
    .select("id, owner_id, version, skill_md")
    .eq("id", id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  if (existing.owner_id !== profile.id) {
    return NextResponse.json({ error: "Forbidden: not the skill owner" }, { status: 403 });
  }

  // Versioning: Pro/Enterprise only
  const body = await req.json().catch(() => ({}));
  const { name, description, category, skill_md, github_url, tags, is_public, version, changelog } = body;

  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (category !== undefined) updates.category = category;
  if (skill_md !== undefined) updates.skill_md = skill_md;
  if (github_url !== undefined) updates.github_url = github_url;
  if (tags !== undefined) updates.tags = tags;
  if (is_public !== undefined) updates.is_public = is_public;

  if (version !== undefined) {
    if (profile.tier === "free") {
      return NextResponse.json(
        { error: "Version history requires Pro or Enterprise plan" },
        { status: 403 }
      );
    }
    updates.version = version;

    // Save version snapshot
    if (skill_md) {
      await supabaseAdmin.from("skill_versions").insert({
        skill_id: id,
        version,
        skill_md,
        changelog: changelog || null,
      });
    }
  }

  const { data, error } = await supabaseAdmin
    .from("skills")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("skills PATCH error:", error);
    return NextResponse.json({ error: "Failed to update skill" }, { status: 500 });
  }

  return NextResponse.json(data);
}

// DELETE /api/skills/[id] — delete a skill (owner only)
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const apiKey = extractApiKey(req);

  if (!apiKey) {
    return NextResponse.json({ error: "Authorization required" }, { status: 401 });
  }

  const profile = await validateApiKey(apiKey);
  if (!profile) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  // Verify ownership
  const { data: existing, error: fetchErr } = await supabaseAdmin
    .from("skills")
    .select("id, owner_id")
    .eq("id", id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  if (existing.owner_id !== profile.id) {
    return NextResponse.json({ error: "Forbidden: not the skill owner" }, { status: 403 });
  }

  const { error } = await supabaseAdmin.from("skills").delete().eq("id", id);

  if (error) {
    console.error("skills DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete skill" }, { status: 500 });
  }

  // Decrement skills_submitted_count
  await supabaseAdmin
    .from("profiles")
    .update({ skills_submitted_count: Math.max(0, profile.skills_submitted_count - 1) })
    .eq("id", profile.id);

  return NextResponse.json({ success: true, id });
}
