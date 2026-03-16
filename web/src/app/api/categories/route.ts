import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

// GET /api/categories — return distinct categories with skill counts
export async function GET() {
  // Fetch all public skill categories
  const { data, error } = await supabaseAdmin
    .from("skills")
    .select("category")
    .eq("is_public", true);

  if (error) {
    console.error("categories GET error:", error);
    return NextResponse.json({ error: "Failed to fetch categories" }, { status: 500 });
  }

  // Count occurrences of each category
  const countMap: Record<string, number> = {};
  for (const row of data ?? []) {
    const cat = row.category?.trim().toLowerCase();
    if (cat) {
      countMap[cat] = (countMap[cat] ?? 0) + 1;
    }
  }

  const categories = Object.entries(countMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return NextResponse.json({
    categories,
    total: categories.length,
  });
}
