import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export type Profile = {
  id: string;
  tier: "free" | "pro" | "enterprise";
  daily_calls_count: number;
  daily_calls_reset_at: string;
  skills_submitted_count: number;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  api_key?: string | null;
  github_username?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
};

export type Skill = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  skill_md: string;
  github_url?: string | null;
  is_public: boolean;
  version: string;
  install_count: number;
  view_count: number;
  upvotes: number;
  created_at: string;
  updated_at: string;
};

// Validate API key and return profile + tier
export async function validateApiKey(apiKey: string): Promise<Profile | null> {
  if (!apiKey || apiKey.length < 8) return null;

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id, tier, daily_calls_count, daily_calls_reset_at, skills_submitted_count")
    .eq("api_key", apiKey)
    .single();

  if (error || !data) return null;

  // Reset daily count if more than 24 hours have passed
  const resetAt = new Date(data.daily_calls_reset_at);
  const now = new Date();
  const hoursSinceReset = (now.getTime() - resetAt.getTime()) / 3600000;

  if (hoursSinceReset >= 24) {
    await supabaseAdmin
      .from("profiles")
      .update({
        daily_calls_count: 0,
        daily_calls_reset_at: now.toISOString(),
      })
      .eq("id", data.id);
    data.daily_calls_count = 0;
  }

  return data as Profile;
}

// Check if user is within their daily call limit
export function checkDailyLimit(profile: { tier: string; daily_calls_count: number }): boolean {
  const limits: Record<string, number> = {
    free: 50,
    pro: Infinity,
    enterprise: Infinity,
  };
  const limit = limits[profile.tier] ?? 50;
  return profile.daily_calls_count < limit;
}

// Get usage stats for analytics (Pro/Enterprise)
export async function getUsageStats(userId: string, days = 7) {
  const since = new Date(Date.now() - days * 86400000).toISOString();

  const { data, error } = await supabaseAdmin
    .from("api_usage")
    .select("tool_name, created_at")
    .eq("user_id", userId)
    .gte("created_at", since)
    .order("created_at", { ascending: false });

  if (error) return null;

  // Aggregate by tool name
  const byTool: Record<string, number> = {};
  for (const row of data ?? []) {
    byTool[row.tool_name] = (byTool[row.tool_name] ?? 0) + 1;
  }

  // Aggregate by day
  const byDay: Record<string, number> = {};
  for (const row of data ?? []) {
    const day = row.created_at.slice(0, 10);
    byDay[day] = (byDay[day] ?? 0) + 1;
  }

  return {
    total: (data ?? []).length,
    by_tool: byTool,
    by_day: byDay,
  };
}
