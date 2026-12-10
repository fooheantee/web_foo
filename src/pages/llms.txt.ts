import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { SITE_DESCRIPTION, SITE_TITLE } from "../consts";

export const prerender = true;

const CATEGORY_ORDER = [
  { id: "identity", label: "Identity" },
  { id: "homelab", label: "Homelab" },
  { id: "security", label: "Security" },
  { id: "dev", label: "Dev" },
  { id: "architecture", label: "Architecture" },
] as const;

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = (site?.toString() ?? "https://heantee.foo").replace(
    /\/+$/,
    "",
  );

  const posts = (await getCollection("blog", ({ data }) => !data.draft)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );

  const grouped = new Map<string, typeof posts>();
  for (const post of posts) {
    const key = (post.data.category || "security").toLowerCase();
    const list = grouped.get(key) ?? [];
    list.push(post);
    grouped.set(key, list);
  }

  const lines: string[] = [
    `# ${SITE_TITLE}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## About",
    "",
    `- [About ${SITE_TITLE}](${baseUrl}/about/): 20 years in IT and 10+ years in cybersecurity (IAM, PAM, Active Directory, Microsoft Entra ID, CyberArk, Okta, and homelab infrastructure).`,
    `- [Blog Index](${baseUrl}/blog/): Complete archive of technical write-ups and homelab notes.`,
    `- [RSS Feed](${baseUrl}/rss.xml): Syndicated feed of all published posts.`,
  ];

  for (const { id, label } of CATEGORY_ORDER) {
    const categoryPosts = grouped.get(id);
    if (!categoryPosts || categoryPosts.length === 0) continue;

    lines.push("", `## ${label}`, "");
    for (const post of categoryPosts) {
      const url = `${baseUrl}/blog/${post.id}/`;
      lines.push(`- [${post.data.title}](${url}): ${post.data.description}`);
    }
  }

  lines.push("");

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
