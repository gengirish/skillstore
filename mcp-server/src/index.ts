import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

const API_URL = process.env.SKILLSTORE_API_URL || "https://skillstore.intelliforge.tech/api";
const API_KEY = process.env.SKILLSTORE_API_KEY || "";

async function callAPI(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`,
      ...(options.headers as Record<string, string> || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error || `API error ${res.status}`);
  }
  return res.json();
}

function formatSkill(s: Record<string, unknown>): string {
  return [
    `**${s.name}** (${s.id})`,
    `Category: ${s.category} | Tags: ${Array.isArray(s.tags) ? s.tags.join(", ") : "—"}`,
    `${s.description}`,
    s.github_url ? `GitHub: ${s.github_url}` : "",
    `⭐ ${s.upvotes} upvotes | 📥 ${s.install_count} installs | v${s.version}`,
  ].filter(Boolean).join("\n");
}

const server = new Server(
  { name: "skillstore", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "search_skills",
      description:
        "Search SkillStore for AI skills by query, category, or tags. Returns matching skills with metadata.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search query" },
          category: {
            type: "string",
            description: "Filter by category (e.g. 'coding', 'research', 'browser')",
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description: "Filter by tags",
          },
          limit: { type: "number", description: "Max results (default 10)" },
        },
        required: ["query"],
      },
    },
    {
      name: "get_skill",
      description:
        "Get full details and SKILL.md content for a specific skill by ID.",
      inputSchema: {
        type: "object",
        properties: {
          skill_id: { type: "string", description: "The skill UUID" },
        },
        required: ["skill_id"],
      },
    },
    {
      name: "list_categories",
      description: "List all available skill categories with skill counts.",
      inputSchema: { type: "object", properties: {} },
    },
    {
      name: "get_trending",
      description: "Get trending skills by install count and upvotes.",
      inputSchema: {
        type: "object",
        properties: {
          period: {
            type: "string",
            enum: ["day", "week", "month"],
            description: "Time period (default: week)",
          },
        },
      },
    },
    {
      name: "submit_skill",
      description:
        "Submit a new skill to SkillStore (requires Pro or Enterprise plan for unlimited submissions; Free plan allows 1 public skill).",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string", description: "Skill name" },
          description: { type: "string", description: "Short description of what the skill does" },
          category: {
            type: "string",
            description: "Category (e.g. coding, research, browser, writing, data)",
          },
          skill_md: { type: "string", description: "Full SKILL.md content" },
          github_url: {
            type: "string",
            description: "Optional GitHub repository URL",
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description: "Tags for discoverability",
          },
          is_public: {
            type: "boolean",
            description: "Public or private skill (default: true). Private requires Pro/Enterprise.",
          },
        },
        required: ["name", "description", "category", "skill_md"],
      },
    },
    {
      name: "get_my_skills",
      description:
        "List your submitted skills (public and private). Requires authentication via SKILLSTORE_API_KEY.",
      inputSchema: { type: "object", properties: {} },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "search_skills": {
        const params = new URLSearchParams({ q: String(args?.query || "") });
        if (args?.category) params.set("category", String(args.category));
        if (args?.limit) params.set("limit", String(args.limit));
        if (Array.isArray(args?.tags)) params.set("tags", (args.tags as string[]).join(","));
        const data = await callAPI(`/skills?${params.toString()}`);
        const skills: Record<string, unknown>[] = (data as { skills?: Record<string, unknown>[] }).skills || [];
        if (!skills.length) {
          return {
            content: [{ type: "text", text: "No skills found for your query. Try different keywords or browse categories with list_categories." }],
          };
        }
        const text =
          `Found ${skills.length} skill(s):\n\n` +
          skills.map(formatSkill).join("\n\n---\n\n");
        return { content: [{ type: "text", text }] };
      }

      case "get_skill": {
        const data = await callAPI(`/skills/${args?.skill_id}`) as Record<string, unknown>;
        const text = [
          formatSkill(data),
          "",
          "## SKILL.md",
          "```markdown",
          data.skill_md,
          "```",
          "",
          "## Install",
          `Copy SKILL.md content into your .claude/skills/${data.name}/ directory.`,
          `Or visit: https://skillstore.intelliforge.tech/skills/${data.id}`,
        ].join("\n");
        return { content: [{ type: "text", text }] };
      }

      case "list_categories": {
        const data = await callAPI("/categories") as { categories?: { name: string; count: number }[] };
        const cats = data.categories || [];
        if (!cats.length) {
          return { content: [{ type: "text", text: "No categories found." }] };
        }
        const text =
          "## SkillStore Categories\n\n" +
          cats.map((c) => `- **${c.name}** — ${c.count} skill${c.count !== 1 ? "s" : ""}`).join("\n") +
          `\n\nTotal: ${cats.reduce((acc, c) => acc + c.count, 0)} skills across ${cats.length} categories.`;
        return { content: [{ type: "text", text }] };
      }

      case "get_trending": {
        const period = String(args?.period || "week");
        const data = await callAPI(`/skills/trending?period=${period}`) as { skills?: Record<string, unknown>[] };
        const skills = data.skills || [];
        if (!skills.length) {
          return { content: [{ type: "text", text: `No trending skills found for period: ${period}.` }] };
        }
        const text =
          `## Trending Skills (${period})\n\n` +
          skills.map((s, i) => `${i + 1}. ${formatSkill(s)}`).join("\n\n---\n\n");
        return { content: [{ type: "text", text }] };
      }

      case "submit_skill": {
        if (!API_KEY) {
          return {
            content: [
              {
                type: "text",
                text: "❌ Authentication required. Set SKILLSTORE_API_KEY in your environment.\nGet your API key at: https://skillstore.intelliforge.tech/dashboard",
              },
            ],
            isError: true,
          };
        }
        const data = await callAPI("/skills", {
          method: "POST",
          body: JSON.stringify(args),
        }) as { id: string; name: string };
        return {
          content: [
            {
              type: "text",
              text: [
                `✅ Skill submitted successfully!`,
                `ID: ${data.id}`,
                `Name: ${data.name}`,
                `View at: https://skillstore.intelliforge.tech/skills/${data.id}`,
                "",
                "Share it with the community! Use get_skill to verify it's live.",
              ].join("\n"),
            },
          ],
        };
      }

      case "get_my_skills": {
        if (!API_KEY) {
          return {
            content: [
              {
                type: "text",
                text: "❌ Authentication required. Set SKILLSTORE_API_KEY in your environment.\nGet your API key at: https://skillstore.intelliforge.tech/dashboard",
              },
            ],
            isError: true,
          };
        }
        const data = await callAPI("/skills/mine") as { skills?: Record<string, unknown>[] };
        const skills = data.skills || [];
        if (!skills.length) {
          return {
            content: [
              {
                type: "text",
                text: "You have no skills submitted yet.\nUse submit_skill to add your first skill!",
              },
            ],
          };
        }
        const text =
          `## Your Skills (${skills.length})\n\n` +
          skills.map(formatSkill).join("\n\n---\n\n");
        return { content: [{ type: "text", text }] };
      }

      default:
        return {
          content: [{ type: "text", text: `Unknown tool: ${name}` }],
          isError: true,
        };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isLimit = msg.toLowerCase().includes("limit") || msg.toLowerCase().includes("tier");
    return {
      content: [
        {
          type: "text",
          text: isLimit
            ? `❌ Tier limit reached: ${msg}\n\nUpgrade your plan at: https://skillstore.intelliforge.tech/pricing`
            : `❌ Error: ${msg}`,
        },
      ],
      isError: true,
    };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
