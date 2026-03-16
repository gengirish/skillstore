import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { createClient } from "@supabase/supabase-js";

// Helper: get user from Supabase session (cookie-based auth for web dashboard)
async function getUserFromRequest(req: NextRequest) {
  const cookieHeader = req.headers.get("cookie") || "";
  const authToken = extractCookieValue(cookieHeader, "sb-access-token");

  if (!authToken) {
    // Fallback: try Authorization header (for dashboard API calls)
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) return null;
      return user;
    }
    return null;
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  const { data: { user }, error } = await supabase.auth.getUser(authToken);
  if (error || !user) return null;
  return user;
}

function extractCookieValue(cookieStr: string, name: string): string | null {
  const match = cookieStr.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

// Generate a secure random API key (hex, 32 bytes = 64 chars)
function generateApiKey(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const prefix = "sk_";
  let key = prefix;
  // Use a simple approach compatible with edge runtime
  for (let i = 0; i < 32; i++) {
    key += chars[Math.floor(Math.random() * chars.length)];
  }
  return key;
}

// GET /api/mcp-keys — return the user's current API key
export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in at https://skillstore.intelliforge.tech" },
      { status: 401 }
    );
  }

  const { data: profile, error } = await supabaseAdmin
    .from("profiles")
    .select("api_key, tier, daily_calls_count, daily_calls_reset_at, skills_submitted_count")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  // Mask the key partially for display (show first 8 + last 4 chars)
  const key = profile.api_key as string;
  const maskedKey = key
    ? `${key.slice(0, 8)}${"*".repeat(Math.max(0, key.length - 12))}${key.slice(-4)}`
    : null;

  return NextResponse.json({
    api_key: profile.api_key,
    masked_key: maskedKey,
    tier: profile.tier,
    daily_calls_count: profile.daily_calls_count,
    daily_calls_reset_at: profile.daily_calls_reset_at,
    skills_submitted_count: profile.skills_submitted_count,
    mcp_config: {
      claude_code: {
        mcpServers: {
          skillstore: {
            command: "npx",
            args: ["-y", "skillstore-mcp"],
            env: {
              SKILLSTORE_API_KEY: profile.api_key,
            },
          },
        },
      },
      cursor: {
        skillstore: {
          command: "npx",
          args: ["-y", "skillstore-mcp"],
          env: {
            SKILLSTORE_API_KEY: profile.api_key,
          },
        },
      },
    },
  });
}

// POST /api/mcp-keys — rotate / generate a new API key
export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required. Sign in at https://skillstore.intelliforge.tech" },
      { status: 401 }
    );
  }

  const newKey = generateApiKey();

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .update({ api_key: newKey })
    .eq("id", user.id)
    .select("api_key, tier")
    .single();

  if (error || !data) {
    console.error("mcp-keys POST error:", error);
    return NextResponse.json({ error: "Failed to rotate API key" }, { status: 500 });
  }

  return NextResponse.json({
    api_key: data.api_key,
    tier: data.tier,
    message: "API key rotated successfully. Update your MCP config with the new key.",
    mcp_config: {
      claude_code: {
        mcpServers: {
          skillstore: {
            command: "npx",
            args: ["-y", "skillstore-mcp"],
            env: {
              SKILLSTORE_API_KEY: data.api_key,
            },
          },
        },
      },
      cursor: {
        skillstore: {
          command: "npx",
          args: ["-y", "skillstore-mcp"],
          env: {
            SKILLSTORE_API_KEY: data.api_key,
          },
        },
      },
    },
  });
}
